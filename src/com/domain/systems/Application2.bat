set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createToken.js" Application2 %1 Regression
node ".\runner\report-postman-results.js" Application2
cmd /k