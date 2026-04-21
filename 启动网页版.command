#!/bin/bash
cd "$(dirname "$0")"

echo "=========================================="
echo "饮食建议工具 - 网页版"
echo "=========================================="
echo ""
echo "正在启动本地服务器..."
echo ""

# 检查端口8000是否被占用
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "⚠️ 端口8000已被占用，尝试使用8001..."
    PORT=8001
else
    PORT=8000
fi

# 启动Python简单HTTP服务器
echo "✅ 服务器已启动！"
echo ""
echo "📱 请在浏览器中访问："
echo "   http://localhost:$PORT"
echo ""
echo "💡 复制上面的地址到浏览器打开即可使用"
echo ""
echo "⚠️ 使用完毕后，按 Ctrl+C 关闭服务器"
echo "=========================================="
echo ""

# 自动打开浏览器
sleep 1
open "http://localhost:$PORT"

# 启动服务器
python3 -m http.server $PORT
