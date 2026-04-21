/**
 * 饮食建议工具 - JavaScript版本
 * V6版本核心算法
 */

// 出生日期
const BIRTH_DATE = new Date(2025, 7, 21); // 月份从0开始，7=8月

/**
 * 计算月龄
 */
function calculateAgeMonths(date = new Date()) {
    const diffTime = date.getTime() - BIRTH_DATE.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays / 30.4375;
}

/**
 * 生成饮食调整建议
 *
 * 核心策略层级：
 * 0. 奶量限制检查（最高优先级！）
 * 1. 生病紧急处理
 * 1.5. 血值严重超标紧急干预
 * 2. 苯累积风险预警 + 蛋白质分解检测
 * 3. 常规调整
 */
function getRecommendations(data) {
    const {
        milk_phe,
        protein_phe,
        special_milk_g,
        phe_current,
        weight_kg,
        phe_last_week = null,
        phe_2weeks_ago = null,
        phe_last_total = null,
        phe_2weeks_total = null,
        weight_gain_kg = 0.2,
        is_sick = false,
        sick_note = "",
        allow_milk_change = "keep"
    } = data;

    const total_phe = milk_phe + protein_phe;
    const age_months = calculateAgeMonths();

    // === 计算当前总奶量（关键约束！）===
    const regular_milk_g = milk_phe / 5.1; // 普奶克数
    const total_milk_g = regular_milk_g + special_milk_g; // 总奶量（克）- 调整时必须保持不变！

    // === 计算蛋白质需求 ===
    const protein_needed = weight_kg * 2.0; // 蛋白质总需求(克/天)

    // === 计算实际蛋白质摄入 ===
    const protein_from_special = special_milk_g * 0.14;
    const protein_from_regular = regular_milk_g * 0.15;
    const protein_from_food = protein_phe > 0 ? protein_phe / 50 : 0;
    const protein_total_actual = protein_from_special + protein_from_regular + protein_from_food;

    // 总蛋白质充足率
    const protein_total_ratio = protein_total_actual / protein_needed;

    // 特奶蛋白占总蛋白的比例
    const special_milk_ratio = protein_total_actual > 0 ? protein_from_special / protein_total_actual : 0;

    // 计算理想特奶需求
    const special_milk_protein_ideal = protein_needed * 0.80;
    const special_milk_needed = special_milk_protein_ideal / 0.14;

    // 蛋白质缺口
    const protein_gap = protein_total_actual < protein_needed ? protein_needed - protein_total_actual : 0;

    // === 计算液体空间约束 ===
    const special_milk_liquid = special_milk_g * 7;
    const regular_milk_liquid = regular_milk_g * 7;
    const total_liquid = special_milk_liquid + regular_milk_liquid;

    // 计算增加特奶需要腾出的液体空间
    const special_milk_needed_liquid = special_milk_needed * 7;
    const liquid_gap = special_milk_needed_liquid - special_milk_liquid;

    // === 第0层：奶量限制检查 ===
    if (total_liquid > 850) {
        return {
            priority: '⚠️ 警告',
            status: '奶量超标',
            action: '减少奶量或用高蛋白替代',
            explanation: `⚠️ 奶量超过建议范围

当前奶量：约${total_liquid.toFixed(0)}ml
建议范围：600-800ml

💡 建议：
  - 减少普奶摄入（腾出液体空间）
  - 用高蛋白食物补充苯（不占液体）
  - 或调整冲调浓度

特奶：${special_milk_g.toFixed(0)}g
普奶：${regular_milk_g.toFixed(0)}g（约${regular_milk_liquid.toFixed(0)}ml）`,
            scenarios: {
                '推荐方案': {
                    milk_phe: Math.max(100, milk_phe - 30),
                    protein_phe: protein_phe + 20,
                    special_milk_g: total_milk_g - Math.max(100, milk_phe - 30) / 5.1,
                    total_phe: Math.max(100, milk_phe - 30) + protein_phe + 20,
                    desc: `减普奶30苯，特奶相应增加${((total_milk_g - Math.max(100, milk_phe - 30) / 5.1) - special_milk_g).toFixed(1)}g，加高蛋白20苯，总奶量${total_milk_g.toFixed(1)}g不变`
                }
            }
        };
    }

    // === 第1层：生病处理 ===
    if (is_sick) {
        return {
            priority: '🚨 紧急',
            status: '生病/发烧',
            action: '停止大部分或全部苯摄入',
            scenarios: {
                '紧急方案': {
                    milk_phe: 0,
                    protein_phe: 0,
                    total_phe: 0,
                    special_milk_g: special_milk_needed * 1.2,
                    desc: '全停苯摄入，特奶增加20%'
                }
            },
            explanation: `⚠️ 生病紧急处理

${sick_note}

生病时身体会分解蛋白质，血值会短时间内大幅升高。
建议停止所有苯摄入，特奶增加到${(special_milk_needed * 1.2).toFixed(0)}g。
降苯3天即可见效。`
        };
    }

    // === 第1.5层：血值严重超标紧急干预 ===
    if (phe_current > 5.0) {
        return {
            priority: '🚨 紧急',
            status: '血值严重超标（>5.0）',
            action: '全特2天紧急降苯',
            scenarios: {
                '紧急方案⭐️': {
                    milk_phe: 0,
                    protein_phe: 0,
                    total_phe: 0,
                    special_milk_g: special_milk_g,
                    desc: '停止所有苯摄入，只喝特奶，持续2天'
                }
            },
            explanation: `🚨 紧急警告：血值严重超标！

当前血值：${phe_current.toFixed(2)}
警戒线：5.0

⚠️ 紧急干预措施：全特2天

什么是"全特"？
  - 停止普奶（0苯）
  - 停止高蛋白食物（0苯）
  - 只喝特奶

为什么要全特2天？
  - 血值>5.0属于严重超标
  - 需要快速降低血值到安全范围
  - 降苯3天见效，全特2天可快速降低

📋 具体操作：

第1天（今天）：
  ✅ 特奶：${special_milk_g.toFixed(0)}g（维持）
  ✅ 普奶：0（停止）
  ✅ 高蛋白：0（停止）
  ✅ 总苯：0

第2天（明天）：
  ✅ 继续全特1天
  ✅ 观察血值变化

第3天及以后：
  ✅ 可以考虑恢复少量苯摄入（20-30苯）
  ✅ 建议复查血值
  ✅ 根据血值决定是否继续加苯

💊 特奶量：
  当前：${special_milk_g.toFixed(0)}g
  建议：维持或略增（不超过${(special_milk_needed * 1.1).toFixed(0)}g）

⏱️ 预期效果：
  - 2-3天内血值应下降到3.0以下
  - 如果3天后仍>4.0，建议就医

⚠️ 注意事项：
  - 全特期间要保证特奶摄入充足
  - 观察孩子精神状态
  - 如有异常及时就医`
        };
    } else if (phe_current > 3.3) {
        const targetMin = (6 <= age_months && age_months < 9) ? 0.5 : 1.0;
        const targetMax = (6 <= age_months && age_months < 9) ? 2.0 : 3.0;

        return {
            priority: '⚠️ 警告',
            status: '血值明显超标（>3.3）',
            action: '全特1天降苯',
            scenarios: {
                '推荐方案⭐️': {
                    milk_phe: 0,
                    protein_phe: 0,
                    total_phe: 0,
                    special_milk_g: special_milk_g,
                    desc: '停止所有苯摄入，只喝特奶，持续1天'
                },
                '保守方案': {
                    milk_phe: Math.max(50, milk_phe - 50),
                    protein_phe: Math.max(0, protein_phe - 20),
                    total_phe: Math.max(50, milk_phe - 50) + Math.max(0, protein_phe - 20),
                    special_milk_g: special_milk_g,
                    desc: '大幅降苯（-70左右）'
                }
            },
            explanation: `⚠️ 警告：血值明显超标

当前血值：${phe_current.toFixed(2)}
警戒线：3.3
目标范围：${targetMin} - ${targetMax}

💡 推荐：全特1天（最有效）

什么是"全特"？
  - 停止普奶（0苯）
  - 停止高蛋白食物（0苯）
  - 只喝特奶

为什么推荐全特？
  - 血值>3.3需要快速干预
  - 全特是最快最有效的降苯方式
  - 1天就能看到明显效果

📋 具体操作：

今天（全特1天）：
  ✅ 特奶：${special_milk_g.toFixed(0)}g（维持）
  ✅ 普奶：0（停止）
  ✅ 高蛋白：0（停止）
  ✅ 总苯：0

明天：
  ✅ 恢复少量苯摄入（30-50苯）
  ✅ 观察血值反应
  ✅ 根据情况逐步调整

💊 特奶量：
  当前：${special_milk_g.toFixed(0)}g
  建议：维持即可

⏱️ 预期效果：
  - 1-2天内血值应下降0.5-1.0
  - 3天后建议复查血值

💡 如果不想全特：
  可以选择"保守方案"，大幅降苯（-70左右）
  但效果可能不如全特明显`
        };
    }

    // === 第2层：趋势风险评估 + 蛋白质分解检测 ===
    if (phe_last_week !== null) {
        const change = phe_current - phe_last_week;

        // === 蛋白质分解检测 ===
        if (phe_2weeks_ago !== null && phe_last_total !== null && phe_2weeks_total !== null) {
            const prev_change = phe_last_week - phe_2weeks_ago;
            const current_change = phe_current - phe_last_week;

            const phe_intake_change_prev = phe_last_total - phe_2weeks_total;
            const phe_intake_change_current = total_phe - phe_last_total;

            const blood_rising = (prev_change > 0.2 || current_change > 0.2) && (prev_change + current_change > 0.4);
            const phe_not_increasing = phe_intake_change_prev <= 10 && phe_intake_change_current <= 10;
            const no_accumulation = phe_intake_change_prev <= 30 && phe_intake_change_current <= 30;

            if (blood_rising && phe_not_increasing && no_accumulation) {
                const new_milk_phe = Math.max(100, milk_phe - 30);
                const new_regular_g = new_milk_phe / 5.1;
                const new_special_g = total_milk_g - new_regular_g;

                return {
                    priority: '🚨 紧急',
                    status: '蛋白质不足 - 身体分解蛋白质',
                    action: '增加特奶或引入能2',
                    scenarios: {
                        '方案A：调整奶配比': {
                            milk_phe: new_milk_phe,
                            protein_phe: protein_phe + 15,
                            special_milk_g: new_special_g,
                            total_phe: new_milk_phe + protein_phe + 15,
                            desc: `普奶减30苯，特奶增加${(new_special_g - special_milk_g).toFixed(1)}g，加高蛋白15苯，总奶量${total_milk_g.toFixed(1)}g不变`
                        },
                        '方案B⭐️：引入能2特奶': {
                            special_milk_g: special_milk_g,
                            milk_phe: milk_phe,
                            protein_phe: protein_phe,
                            total_phe: total_phe,
                            desc: `混合能1+能2（能2蛋白含量更高20%），总奶量${total_milk_g.toFixed(1)}g不变`
                        }
                    },
                    explanation: `🚨 检测到蛋白质分解风险！

📊 前两周数据分析（关键！）：

  血值趋势：
  └─ 前周: ${phe_2weeks_ago.toFixed(2)}
  └─ 上周: ${phe_last_week.toFixed(2)} (${prev_change >= 0 ? '+' : ''}${prev_change.toFixed(2)})
  └─ 本周: ${phe_current.toFixed(2)} (${current_change >= 0 ? '+' : ''}${current_change.toFixed(2)})
  → 连续上涨${(prev_change + current_change).toFixed(2)}

  苯摄入趋势（考虑累积效应）：
  └─ 前周: ${phe_2weeks_total.toFixed(0)}苯
  └─ 上周: ${phe_last_total.toFixed(0)}苯 (${phe_intake_change_prev >= 0 ? '+' : ''}${phe_intake_change_prev.toFixed(0)})
  └─ 本周: ${total_phe.toFixed(0)}苯 (${phe_intake_change_current >= 0 ? '+' : ''}${phe_intake_change_current.toFixed(0)})
  → 前两周苯摄入${phe_intake_change_prev + phe_intake_change_current <= 0 ? '持平或减少' : '略增不足30'}

⚠️ 关键发现：
  ✗ 苯摄入前两周${phe_intake_change_prev + phe_intake_change_current <= 0 ? '持续未增加' : '虽略增但不足以解释血值涨幅'}
  ✗ 血值却连续上涨
  ✗ 已排除苯累积效应（前两周苯增加不大）

  → 血值上涨的苯来源：身体分解自身蛋白质！

医学原理（《绝版错币》p99）：
  "蛋白质摄入不足，体内蛋白质将分解弥补，
   但会释放出苯丙氨酸，造成血值升高"

当前蛋白质状况：
  总蛋白充足率：${(protein_total_ratio * 100).toFixed(0)}%
  特奶占比：${(special_milk_ratio * 100).toFixed(0)}%
  特奶摄入：${special_milk_g.toFixed(0)}g / ${special_milk_needed.toFixed(0)}g
  蛋白质缺口：${protein_gap.toFixed(1)}g/天

💡 推荐方案B⭐️：引入能2特奶
  - 能2蛋白含量比能1高20%（0.14 → 0.168）
  - 同样克数提供更多蛋白质
  - 或用更少液体达到同样蛋白质
  - 混合能1+能2使用，逐步提高蛋白质摄入

🍼 液体空间：
  当前奶量：${total_liquid.toFixed(0)}ml
  ${total_liquid > 700 ? '⚠️ 空间紧张，能2特别适合' : '✅ 空间充足'}

⏱️ 预期效果：
  1周后血值应稳定或略降
  如果还涨，继续增加能2比例`
                };
            }
        }

        // === 苯累积风险检测 ===
        let risk_score = 0;
        const risk_factors = [];

        if (change > 0.8) {
            risk_score += 5;
            risk_factors.push(`涨幅过猛(${change >= 0 ? '+' : ''}${change.toFixed(2)})`);
        } else if (change > 0.5) {
            risk_score += 3;
            risk_factors.push(`涨幅较大(${change >= 0 ? '+' : ''}${change.toFixed(2)})`);
        }

        if (phe_current > 2.5 && change > 0.3) {
            risk_score += 2;
            risk_factors.push('高位上涨');
        }

        let phe_intake_info = "";
        if (phe_last_total !== null && phe_2weeks_total !== null) {
            const phe_2week_increase = total_phe - phe_2weeks_total;
            if (phe_2week_increase > 50) {
                risk_score += 3;
                risk_factors.push(`前两周苯增加${phe_2week_increase.toFixed(0)}`);
                phe_intake_info = `\n  前两周苯增加：${phe_2week_increase.toFixed(0)}（累积效应明显）`;
            } else if (phe_2week_increase > 30) {
                risk_score += 2;
                risk_factors.push(`前两周苯略增${phe_2week_increase.toFixed(0)}`);
                phe_intake_info = `\n  前两周苯增加：${phe_2week_increase.toFixed(0)}（有累积效应）`;
            } else {
                phe_intake_info = `\n  前两周苯变化：${phe_2week_increase >= 0 ? '+' : ''}${phe_2week_increase.toFixed(0)}（累积效应不明显）`;
            }
        }

        if (risk_score >= 3) {
            const base_reduce = risk_score >= 5 ? -20 : -15;
            const new_milk_phe = Math.max(100, milk_phe + base_reduce);
            const new_regular_milk_g = new_milk_phe / 5.1;
            const new_special_milk_g = total_milk_g - new_regular_milk_g;

            return {
                priority: risk_score >= 5 ? '🚨 高风险' : '⚠️ 中风险',
                status: '苯累积风险',
                action: '需要降苯',
                scenarios: {
                    '标准⭐️': {
                        milk_phe: new_milk_phe,
                        protein_phe: protein_phe > 20 ? Math.max(0, protein_phe - 5) : protein_phe,
                        special_milk_g: new_special_milk_g,
                        desc: `普奶${base_reduce}苯，特奶增加${(new_special_milk_g - special_milk_g).toFixed(1)}g，总奶量${total_milk_g.toFixed(1)}g不变`
                    }
                },
                explanation: `⚠️ 检测到苯累积风险

风险因素：${risk_factors.join(' + ')}

📊 分析：
  血值涨幅：${change >= 0 ? '+' : ''}${change.toFixed(2)}${phe_intake_info}

⚠️ 苯有累积效应：
  - 前1-2周摄入的苯，可能在本周才反映到血值
  - 即使现在降苯，血值可能还会涨1-2周
  - 但好消息：降苯3天就能见效，只是完全稳定需要时间

💊 当前特奶：${special_milk_g.toFixed(0)}g / ${special_milk_needed.toFixed(0)}g
🍼 当前奶量：${total_liquid.toFixed(0)}ml`
            };
        }
    }

    // === 第3层：常规调整 ===
    let target_min = 1.0;
    let target_max = 3.0;

    if (6 <= age_months && age_months < 9) {
        target_min = 0.5;
        target_max = 2.0;
    }
    if (weight_gain_kg > 0.25) {
        target_min = Math.max(0.3, target_min - 0.3);
    }

    let status = "";
    let base_adjust = 0;
    let adjust_target = "";
    let trend_note = "";

    if (phe_current < target_min) {
        const gap = target_min - phe_current;
        status = gap > 0.5 ? "明显偏低" : "略低于目标";
        base_adjust = gap > 0.5 ? 15 : 10;
        adjust_target = "高蛋白";
    } else if (phe_current > target_max) {
        const gap = phe_current - target_max;
        status = gap > 1.0 ? "明显偏高" : "略高于目标";
        base_adjust = gap > 1.0 ? -15 : -10;
        adjust_target = "普奶";
    } else {
        status = "正常范围内";
        base_adjust = 0;
        adjust_target = "-";

        // 趋势分析
        if (phe_last_week !== null && phe_last_total !== null) {
            const blood_change = phe_current - phe_last_week;
            const phe_intake_change = total_phe - phe_last_total;

            if (blood_change < -0.3 && phe_intake_change < -20) {
                base_adjust = 10;
                adjust_target = "高蛋白";
                status = "正常但下降趋势";
                trend_note = `\n⚠️ 趋势预警：血值${blood_change.toFixed(2)}，本周减苯${phe_intake_change.toFixed(0)}，血值可能继续降`;
            } else if (blood_change > 0.3 && phe_intake_change > 20) {
                base_adjust = 0;
                status = "正常但上升趋势";
                trend_note = `\n💡 趋势观察：血值${blood_change >= 0 ? '+' : ''}${blood_change.toFixed(2)}，本周加苯${phe_intake_change >= 0 ? '+' : ''}${phe_intake_change.toFixed(0)}，建议观察或略减苯`;
            } else if (blood_change < -0.2 && phe_intake_change >= 0) {
                base_adjust = 5;
                adjust_target = "高蛋白";
                status = "正常但小幅下降";
                trend_note = `\n💡 趋势观察：血值${blood_change.toFixed(2)}，苯摄入未减，建议略加苯`;
            }
        }
    }

    // 生成方案
    const scenarios = {};
    const conservative_adjust = base_adjust !== 0 ? (base_adjust > 0 ? 10 : -10) : 0;

    if (base_adjust > 0) { // 加苯
        scenarios['保守⭐️'] = {
            milk_phe: milk_phe,
            protein_phe: protein_phe + conservative_adjust,
            total_phe: milk_phe + protein_phe + conservative_adjust,
            special_milk_g: special_milk_g,
            adjust: conservative_adjust,
            desc: `高蛋白+${conservative_adjust}苯（不占液体），总奶量${total_milk_g.toFixed(1)}g不变`
        };

        if (allow_milk_change === 'increase') {
            scenarios['增加特奶'] = {
                milk_phe: milk_phe,
                protein_phe: protein_phe,
                total_phe: total_phe,
                special_milk_g: special_milk_g + 15,
                adjust: 0,
                desc: `特奶增加15g，总奶量${(total_milk_g + 15).toFixed(1)}g（+15g）`
            };
        }
    } else if (base_adjust < 0) { // 降苯
        if (allow_milk_change === 'keep') {
            const new_milk_phe = Math.max(100, milk_phe + conservative_adjust);
            const new_regular_milk_g = new_milk_phe / 5.1;
            const new_special_milk_g = total_milk_g - new_regular_milk_g;

            scenarios['保守⭐️'] = {
                milk_phe: new_milk_phe,
                protein_phe: protein_phe,
                total_phe: new_milk_phe + protein_phe,
                special_milk_g: new_special_milk_g,
                adjust: conservative_adjust,
                desc: `普奶${conservative_adjust}苯，特奶增加${(new_special_milk_g - special_milk_g).toFixed(1)}g，总奶量${total_milk_g.toFixed(1)}g不变`
            };
        } else if (allow_milk_change === 'decrease') {
            const new_milk_phe = Math.max(100, milk_phe + conservative_adjust);
            const new_regular_milk_g = new_milk_phe / 5.1;

            const min_special_milk_g = special_milk_needed * 0.8;
            const can_reduce_special = special_milk_g > min_special_milk_g + 5;

            let new_special_milk_g;
            let special_reduce_note = "";
            let new_protein_phe = protein_phe;

            if (can_reduce_special) {
                const reduce_amount = Math.min(10, special_milk_g - min_special_milk_g);
                new_special_milk_g = special_milk_g - reduce_amount;
                special_reduce_note = `，特奶减${reduce_amount.toFixed(1)}g`;
                new_protein_phe = Math.max(0, protein_phe - 5);
            } else {
                new_special_milk_g = special_milk_g;
            }

            const new_total_milk = new_regular_milk_g + new_special_milk_g;
            const total_reduce = total_milk_g - new_total_milk;

            scenarios['保守⭐️'] = {
                milk_phe: new_milk_phe,
                protein_phe: new_protein_phe,
                total_phe: new_milk_phe + new_protein_phe,
                special_milk_g: new_special_milk_g,
                adjust: conservative_adjust,
                desc: `普奶${conservative_adjust}苯${special_reduce_note}，总奶量${new_total_milk.toFixed(1)}g（-${total_reduce.toFixed(1)}g）`
            };
        } else { // increase
            scenarios['保守⭐️'] = {
                milk_phe: milk_phe,
                protein_phe: Math.max(0, protein_phe + conservative_adjust),
                total_phe: milk_phe + Math.max(0, protein_phe + conservative_adjust),
                special_milk_g: special_milk_g,
                adjust: conservative_adjust,
                desc: `高蛋白${conservative_adjust}苯，总奶量${total_milk_g.toFixed(1)}g不变`
            };
        }
    } else { // 维持
        scenarios['保守⭐️'] = {
            milk_phe: milk_phe,
            protein_phe: protein_phe,
            total_phe: milk_phe + protein_phe,
            special_milk_g: special_milk_g,
            adjust: 0,
            desc: `维持当前方案，总奶量${total_milk_g.toFixed(1)}g不变`
        };
    }

    let stage_note = "";
    if (6 <= age_months && age_months < 9) {
        stage_note = `\n👶 ${age_months.toFixed(1)}月龄大运动期，血值偏低属正常`;
    }
    if (weight_gain_kg > 0.25) {
        stage_note += `\n🚀 体重增长${weight_gain_kg.toFixed(2)}kg/周，血值会更低`;
    }

    const special_milk_ratio_pct = special_milk_needed > 0 ? (special_milk_g / special_milk_needed * 100) : 100;

    let strategy_note = "";
    if (base_adjust > 0) {
        strategy_note = `💡 建议：加高蛋白苯${conservative_adjust}左右（不占液体空间）`;
    } else if (base_adjust < 0) {
        if (allow_milk_change === 'keep') {
            strategy_note = `💡 建议：减普奶苯${conservative_adjust}，特奶相应增加（总量不变）`;
        } else if (allow_milk_change === 'decrease') {
            strategy_note = `💡 建议：减普奶苯${conservative_adjust}，总奶量会相应减少`;
        } else {
            strategy_note = `💡 建议：减高蛋白苯${conservative_adjust}（不动奶量）`;
        }
    } else {
        strategy_note = "💡 建议：维持当前方案";
    }

    return {
        priority: '✅ 常规',
        status: status,
        scenarios: scenarios,
        explanation: `📊 血值：${phe_current.toFixed(2)} → ${status}
🎯 目标：${target_min.toFixed(1)} - ${target_max.toFixed(1)}
💊 特奶：${special_milk_g.toFixed(1)}g / ${special_milk_needed.toFixed(0)}g（${special_milk_ratio_pct.toFixed(0)}%）
📌 总苯：${milk_phe}(普奶) + ${protein_phe}(高蛋白) = ${total_phe}
🍼 奶量：约${total_liquid.toFixed(0)}ml（7-8月龄限制600-800ml）
${stage_note}${trend_note}

⏱️ 滞后效应：
  加苯1-2周见效，降苯3天见效

${strategy_note}`
    };
}
