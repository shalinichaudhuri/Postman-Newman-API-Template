set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createSessionCookie.js" Application1 UAT Regression
node ".\runner\report-postman-results.js" Application1
cmd /k