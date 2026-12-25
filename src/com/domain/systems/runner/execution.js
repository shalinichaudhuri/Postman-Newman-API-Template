require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../../.env.local'), override: false });
var Excel = require('exceljs');
var wb = new Excel.Workbook();
const path = require('path');
const rmdir = require('rmdir');
const newman = require('newman');
var async = require("async");
const dateFormat = require('date-and-time');
const fs = require('fs-extra');
//const https = require('http')
const https = require('https')
const myArgs = process.argv.slice(2);

const serviceName =myArgs[0];
const platform = myArgs[1];
const sheetName = myArgs[2];
//var build_id = process.argv[2];
var build_id = 111;

var pathData = [];
var jsonPath = [];
var workingDir = process.cwd();
//var executionID = "PROJ-123";
var projectName= serviceName;
var pathPrefix2 = '/api/xray';
console.log("Executing in Platform ", platform);
console.log("Exceuting sheet ", sheetName);
//Setting filePath is where we retrieve the exe_priority_set for services folder

const filePath = path.join(workingDir, "./services/",serviceName,"/exe_priority_set/",platform+".xlsx");
const resultsPath1 = path.join(workingDir,"./services/",serviceName,"/results/"+projectName +"/"+platform+"/"+sheetName+"/json/");
const resultsPath2 = path.join(workingDir,"./services/",serviceName,"/results/"+projectName +"/"+platform+"/"+sheetName+"/htmlextra/");
var outputFolder = projectName +"/"+platform+"/"+sheetName+"/";

var dateStr = dateFormat.format(new Date(), 'YYYY-MM-DD HH_mm');
var outputFeed = {
		'platform': platform,
		'runtime': dateStr,
		'buildtag': 'build',
		'jobname': 'jobname',
		'run_history': {}
};

var host = 'results-api.example.invalid';
var port = '443';
var pathPrefix = '/api/db';

wb.xlsx.readFile(filePath).then(
    async function () {
        var sh = wb.getWorksheet(sheetName);
        for (i = 2; i <= sh.rowCount; i++) {
            if ((sh.getRow(i).getCell(6).toString()).toUpperCase() === "YES") {
                pathData.push({
                    apiname: sh.getRow(i).getCell(1),
                    jsonPath: sh.getRow(i).getCell(2),
                    dataPath: sh.getRow(i).getCell(3),
                    envPath: sh.getRow(i).getCell(4),
                    globalEnvPath:sh.getRow(i).getCell(5),
                    ticketId: sh.getRow(i).getCell(7)
                });
            }
        }
        
        var postmanPromise = processPostmanCollection();
        await postmanPromise;
        
    });
    
function processPostmanCollection() {
	console.log("==== processPostmanCollection ====:::"+pathData.length);
    let promise = new Promise( async (resolve, reject) => {
        var jsonPath, dataFilePath, envFilePath,globalEnvFilePath,execId;
        //var build_id = process.argv[2];
        rmdir(resultsPath1, function (err, dirs, files) {
        });
        rmdir(resultsPath2, function (err, dirs, files) {
        });
        for (i = 0; i < pathData.length; i++) {
            console.log('Executing Scripts for "' + pathData[i].apiname + '"');
            jsonPath = path.join(workingDir,(pathData[i].jsonPath).toString());
            dataFilePath = path.join(workingDir,(pathData[i].dataPath).toString());
            envFilePath = path.join(workingDir,(pathData[i].envPath).toString());
            globalEnvFilePath=path.join(workingDir,(pathData[i].globalEnvPath).toString());
            console.log('Test Exec ID is '+pathData[i].ticketId.toString());
            execId = pathData[i].ticketId.toString()
            
            var runDetails = { 'postmanfile': jsonPath};
            runDetails.envfile = envFilePath;
            runDetails.htmloutfile = outputFolder+"htmlextra/" + pathData[i].apiname+'_report.html';
            runDetails.jsonoutfile = outputFolder+"json/" + pathData[i].apiname+'.json'
            runDetails.runplatform = platform;
            runDetails.productname = pathData[i].apiname.toString();
            outputFeed.run_history[pathData[i].apiname.toString()] = runDetails
            
            var inputJson = {
                //iterationCount: iterationCount,
                //exportEnvironment: envFilePath.toString(),
                delayRequest: 3000,
                globals: globalEnvFilePath.toString(),
				//exportGlobals: globalEnvFilePath.toString(),
                environment: envFilePath.toString(),
				exportEnvironment: envFilePath.toString(),
                iterationData: dataFilePath.toString(),
                insecure: 'false',
                collection: jsonPath.toString(),
                folder:pathData[i].apiname.toString(),
                ticketId: pathData[i].ticketId.toString(),
                reporters: ['reload-globals','cli','json','htmlextra'],
                'reporter': {
                      'reload-globals': {
                        globalsPath: globalEnvFilePath.toString(),
                     },
                    'json': {
                        'export': resultsPath1 + pathData[i].apiname+'.json'
                    },
                    htmlextra: {
                         export: resultsPath2 + pathData[i].apiname+'_report.html',
                         logs: true,
                         showOnlyFails: false,
                         noSyntaxHighlighting: false,
                         browserTitle: "New User API Automation Report",
                         title: "HTML Report",
                         displayProgressBar: true
                    }
                }
            }

            var currentWorkingDir = process.cwd();
            if((currentWorkingDir == envFilePath.toString()) && !envFilePath.includes(".json")) delete inputJson['environment'];
            if((currentWorkingDir == dataFilePath.toString()) && !dataFilePath.includes(".json")) delete inputJson['iterationData'];
            if((currentWorkingDir == globalEnvFilePath.toString()) && !globalEnvFilePath.includes(".json")) delete inputJson['globals'];
            
            var newmanPromise = runNewman(inputJson, execId);
            await newmanPromise;
        }
        console.log("out:"+JSON.stringify(outputFeed));
		fs.outputJsonSync(path.join(workingDir, "./services/",serviceName,"/results/"+projectName+".json"), outputFeed);
        resolve();
    });
    return promise;
}


async function runNewman(inputJson, execId){
	console.log("runNewmans ===");
	console.log(inputJson);
    let promise = new Promise( (resolve, reject) =>{
        
        newman.run(inputJson, async (err, summary) => {
            if (err) {
                throw err;
            }
            resolve();
            console.log('results file: '+inputJson.reporter.json.export);
            console.log('failures count '+summary.run.failures.length);
            console.log('collection run complete: ' + jsonPath);
			console.log('Summary start =====================');
			//console.log(summary);
			console.log('Summary ENDDDDDDDDDDDDDDDD =====================');
			for ( executionCounter = 0; executionCounter < summary.run.executions.length; executionCounter++ )
			{
				if (summary.run.executions[executionCounter].assertions != undefined)
				{
					for (assertionsCounter = 0; assertionsCounter <  summary.run.executions[executionCounter].assertions.length; assertionsCounter++) {
                        //console.log(summary.run.executions[executionCounter]);
						if ( summary.run.executions[executionCounter].assertions[assertionsCounter].assertion.includes('||') )
						{
							var assertTicketID = summary.run.executions[executionCounter].assertions[assertionsCounter].assertion.split('||')[1].trim();
							var failLength = 0;
							if ( summary.run.executions[executionCounter].assertions[assertionsCounter].error != undefined )
							{
								failLength = 1;
							}
							console.log("===========assertTicketID================"+assertTicketID);
							
		                    var promiseinvokePutTestDetailsXray = invokePutTestDetailsXray(failLength, assertTicketID, execId);
		                    //await promiseinvokePutTestDetailsXray;
						}
					}
				}
			}
			
        });
    });
    return promise;
}

// Posts execution results to Xray Cloud
function invokePutTestDetailsXray(failureCount, testCaseID, execId){
	 console.log("invokePutTestDetailsXray testCaseID ");
	 console.log(testCaseID);
   let promise = new Promise( (resolve, reject) =>{
       var status = failureCount>0 ? 'FAILED' : 'PASSED';

       // Step 1: Authenticate with Xray Cloud
       const authBody = JSON.stringify({
           client_id: process.env.XRAY_CLIENT_ID,
           client_secret: process.env.XRAY_CLIENT_SECRET
       });
       const authOptions = {
           host: 'xray.cloud.getxray.app',
           port: '443',
           path: '/api/v1/authenticate',
           method: 'POST',
           headers: {
               'Content-Type': 'application/json',
               'Content-Length': authBody.length
           }
       };

       const authRequest = https.request(authOptions, (authRes) => {
           console.log(`Auth statusCode from invokePutTestDetailsXray:: ${authRes.statusCode}`);
           var tokenData = '';
           authRes.on('data', (chunk) => {
               tokenData += chunk;
           });
           authRes.on('end', () => {
               // Xray returns token as a quoted JSON string — strip quotes
               var token = tokenData.replace(/"/g, '').trim();
               console.log('Auth token received for testCaseID::'+testCaseID);

               // Step 2: Import execution result to Xray
               const xrayBody = JSON.stringify({
                   testExecutionKey: execId,
                   tests: [{
                       testKey: testCaseID,
                       status: status,
                       comment: ''
                   }]
               });
               const xrayOptions = {
                   host: 'xray.cloud.getxray.app',
                   port: '443',
                   path: '/api/v2/import/execution',
                   method: 'POST',
                   headers: {
                       'Content-Type': 'application/json',
                       'Content-Length': xrayBody.length,
                       'Authorization': 'Bearer ' + token
                   }
               };

               const xrayRequest = https.request(xrayOptions, (res) => {
                   console.log(`statusCode from invokePutTestDetailsXray::  ${res.statusCode}`);
                   console.log('ticketId invokePutTestDetailsXray::'+testCaseID);
                   res.on('data', async (d) => {
                       process.stdout.write("Response Data from invokePutTestDetailsXray:: "+d);
                       resolve();
                   });
               });

               xrayRequest.on('error', (error) => {
                   console.error("Error from invokePutTestDetailsXray Xray:: "+error);
                   reject(error);
               });

               xrayRequest.write(xrayBody);
               xrayRequest.end();
           });
       });

       authRequest.on('error', (error) => {
           console.error("Error from invokePutTestDetailsXray Auth:: "+error);
           reject(error);
       });

       authRequest.write(authBody);
       authRequest.end();
   });
   return promise;
}

/*function invokePutTestDetailsXray(failureCount, testCaseID, execId){
	 console.log("invokePutTestDetailsXray testCaseID ");
	 console.log(testCaseID);
   let promise = new Promise( (resolve, reject) =>{
       var status = failureCount>0 ? 'failed' : 'passed';
       var input =  {
                               'comments':'',
                               'scenarioName':testCaseID,
                               'testCaseID':testCaseID,
								'xrayTestExecutionID': execId,
                               'testCaseStatus':status
                   };
       const data = JSON.stringify(input);
       const options = {
           host: host,
           port: port,
           path: pathPrefix2+'/genericTestsToXray',
           method: 'PUT',
           headers: {
               'Content-Type': 'application/json',
               'Content-Length': data.length
           }
           }
       const request = https.request(options, (res) => {
       console.log(`statusCode from invokePutTestDetailsXray::  ${res.statusCode}`)
       console.log('ticketId invokePutTestDetailsXray::'+testCaseID);
       
       res.on('data', async (d) => {
           process.stdout.write("Response Data from invokePutTestDetailsXray:: "+d)
           resolve();
       })
       });

       request.on('error', (error) => {
       console.error("Error from invokePutTestDetailsXray::: "+error)
       })
       
       request.write(data);
       request.end();
   });
   return promise;
}*/