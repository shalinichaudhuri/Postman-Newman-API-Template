set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createSessionCookie.js" Application4 %1 Regression
node ".\runner\report-postman-results.js" Application4
cmd /k