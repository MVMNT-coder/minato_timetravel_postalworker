@echo off
rem ============================================================
rem  時空郵便局：展示用の起動ファイル（Windows・2画面）（DirectShow版：ふつうの start-exhibit.bat でカメラが映らないときに使う）
rem  メイン画面に体験、左のサブ画面に配達レポートを開きます。
rem  起動すると、待機画面の左下にカメラの状態が出ます（カメラOK／カメラNG）。
rem
rem  事前の準備：
rem   1. Windowsの「設定」→「ディスプレイ」で「表示画面を拡張する」を選ぶ
rem   2. 並び順は実際の配置どおり、サブを左に置く
rem   3. 下の SUB_X を、サブ画面の左端の位置にする（サブが左で1920x1080なら -1920）
rem ============================================================
setlocal
set "URL=https://mvmnt-coder.github.io/minato_timetravel_postalworker/index.html"
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
set "SUB_X=-1920"

rem 開いているChromeをすべて終了する
rem  ・Chromeが裏で動いたままだと、下の設定が効かない
rem  ・別のChromeがカメラを握ったままだと、展示の画面でカメラが開けない
rem ※ 展示用PCで使う前提。作業中のタブも閉じるので注意
taskkill /im chrome.exe /f >nul 2>&1
timeout /t 3 /nobreak >nul

rem カメラを DirectShow という古い方式で読む（一部のカメラは、こちらでないと開けない）
set "CAMFIX=--disable-features=MediaFoundationVideoCapture"

rem サブ画面（左）：配達レポート（カメラは使わない）
start "" "%CHROME%" %CAMFIX% --new-window --window-position=%SUB_X%,0 --window-size=1920,1080 --start-fullscreen "%URL%?view=archive"
timeout /t 3 /nobreak >nul

rem メイン画面：体験（展示モード）
start "" "%CHROME%" %CAMFIX% --new-window --window-position=0,0 --window-size=1920,1080 --start-fullscreen --autoplay-policy=no-user-gesture-required "%URL%?exhibit=1"

rem ウィンドウが思った画面に出ないとき：
rem   そのウィンドウを選んで Windows + Shift + ← または → で画面を移し、F11 で全画面にする
endlocal
