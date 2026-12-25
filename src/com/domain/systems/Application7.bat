set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createToken.js" Application7 DEV Regression
node ".\runner\report-postman-results.js" Application7
cmd /k