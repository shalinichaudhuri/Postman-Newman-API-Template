set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createToken.js" Application5  %1 Regression
node ".\runner\report-postman-results.js" Application5
cmd /k