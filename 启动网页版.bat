@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==========================================
echo 饮食建议工具 - 网页版
echo ==========================================
echo.
echo 正在启动本地服务器...
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Python
    echo.
    echo 请访问 https://www.python.org/downloads/
    echo 下载并安装Python 3
    echo.
    pause
    exit /b
)

echo ✓ 服务器已启动！
echo.
echo 📱 请在浏览器中访问：
echo    http://localhost:8000
echo.
echo 💡 浏览器会自动打开，如果没有请手动复制上面的地址
echo.
echo ⚠️ 使用完毕后，关闭此窗口即可
echo ==========================================
echo.

REM 2秒后自动打开浏览器
timeout /t 2 /nobreak >nul
start http://localhost:8000

REM 启动服务器
python -m http.server 8000

pause
