set "batchDir=%~dp0"

pushd "%batchDir%"

set HTTP_PROXY=
set HTTPS_PROXY=

jps -m
node ".\utility\createToken.js" Application6 QA %1
node ".\runner\report-postman-results.js" Application6
cmd /k