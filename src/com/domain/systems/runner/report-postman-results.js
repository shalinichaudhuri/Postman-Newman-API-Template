const fs = require('fs-extra');
const path = require('path');
const handlebars = require('handlebars');
const dateFormat = require('date-and-time');
const myArgs = process.argv.slice(2);

const serviceName =myArgs[0];
//const platform = myArgs[1];
//const sheetName = myArgs[2];

console.log('dirname: ' + __dirname);
console.log('process.cwd(): ' + process.cwd());

var scriptDir = __dirname;
//var platform = process.argv[3];
//var platform = 'Beta';
var projectName= serviceName;
//var platform = 'MFD'
//console.log("platform:"+platform);
//var build_id = process.argv[2];
//var workingDir = path.join(process.cwd(), 'target');
//var newmanDir = path.join(workingDir, 'newman');
//var resultsDir=path.join(process.cwd(),"./services/",serviceName,"/results/"+projectName +"/"+platform+"/"+sheetName+"/json/");
var result="";
const resultsPath = path.join(process.cwd(),"./services/",serviceName,"/results/");

//var indexTemplate = path.join(scriptDir, 'templates/newman/material.hbs');
var indexTemplate = path.join(scriptDir, 'templates/newman/index-template.hbs');

var indexTemplate1 = path.join(scriptDir, 'templates/newman/index-template1.hbs');
var indexTemplate2 = path.join(scriptDir, 'templates/newman/index-template2.hbs');

var runTemplate = path.join(scriptDir, 'templates/newman/run-template.hbs');
for(var i=1;i<2;i++)
{
	var indexTemplate = path.join(scriptDir, 'templates/newman/index-template.hbs');

var indexData = fs.readJsonSync(path.join(process.cwd(),"./services/",serviceName,"/results/"+projectName +".json"), "utf8");
//console.log('indexData: ' + JSON.stringify(indexData));

indexData.runtime = dateFormat.format(dateFormat.parse(indexData.runtime, 'YYYY-MM-DD HH_mm'), 'MMM D YYYY h:mm A');

indexData.totals = {
		'stats': {
			'requestsTotal': 0,
			'requestsFailed': 0,
			'requestsUntested': 0,
			'assertionsTotal': 0,
			'assertionsFailed': 0,
			'avgResponsTime': 0,
			'avgSuccessResponsTime': 0,
			'totalTime': 0,
			'maxTimeSuccess': 0,
			'maxTimeError': 0
		},
		'responseCodeSummary': {}
};

var maxTimeSuccess = 0;
var maxTimeError = 0;
var totalResponseTime = 0;
var responseCount = 0;
var totalSuccessResponsetime = 0;
var successResponsCount = 0;

// create summary data json
Object.keys(indexData.run_history).forEach(function(key) {
	console.log('key: ' + key);
	var run = indexData.run_history[key];
	var results = fs.readJsonSync(resultsPath + run.jsonoutfile);
	console.log("results***",results);
	
	//console.log("status*****:", results.run.stats.iterations.total);
	var summary = {
			
			'stats': {
					'iterations': (results.run.stats.iterations.total),
					'requestsTotal': (results.run.stats.assertions.total),
					'requestsFailed': results.run.stats.assertions.failed,
					'requestsSuccessful': (results.run.stats.assertions.total) - results.run.stats.assertions.failed,
					'requestsUntested': 0,
					'assertionsTotal': (results.run.stats.assertions.total),
					'assertionsFailed': (results.run.stats.assertions.failed),
					'avgResponsTime': results.run.timings.responseAverage.toFixed(2),
					'totalTime': results.run.timings.completed - results.run.timings.started,
					'maxTimeSuccess': 0,
					'maxTimeError': 0
			},
			'testSummaries': [],
			'responseCodeTotals': []
	};
	var skip=0;
	results.run.executions.forEach(function(execution) {
		console.log("each-execution -starts here");
		console.log("each-execution:",execution);
		console.log("each-execution - ends  here");
		++skip;
		console.log("skip:",skip);
		if(skip%2===0)
		{
			
		console.log("execution:",execution);
		console.log("execution --- END");
		var reqSummary;
		var reqPath = execution.request.url.path.join('/');
    	var url = execution.request.url.protocol + "://" 
    				+ execution.request.url.host.join(".") 
    				+ "/" + execution.request.url.path.join('/');
					
					//console.log("url:"+url);
    	
        if (execution.requestError) {
			//console.log("hi:",execution.assertions);
			if(typeof execution.assertions==="undefined")
			{
				reqSummary = {
					'name': execution.item.name,
					'path': reqPath,
					'url': url, 
					'verb': execution.item.request.method,
					'responseCode': execution.requestError.code,
					'responseStatus': (execution.requestError.code + " " 
										+ execution.requestError.syscall + " " 
										+ execution.requestError.address + " "
										+ execution.requestError.port),
					'responseTime': 0,
					'responseSize': 0,
					'assertionsCount': execution.testScript.length,
					'assertionsFailed': execution.testScript.length
				}
			}
			else{
				reqSummary = {
					'name': execution.item.name,
					'path': reqPath,
					'url': url, 
					'verb': execution.item.request.method,
					'responseCode': execution.requestError.code,
					'responseStatus': (execution.requestError.code + " " 
										+ execution.requestError.syscall + " " 
										+ execution.requestError.address + " "
										+ execution.requestError.port),
					'responseTime': 0,
					'responseSize': 0,
					'assertionsCount': execution.assertions.length,
					'assertionsFailed': execution.assertions.length
				}
			}

        } else {
          //console.log("s:"+execution.item.name + '    '+typeof execution.assertions);
		  if(typeof execution.assertions==="undefined")
		  {
			reqSummary = {
				'id': execution.item.id,
				'name': execution.item.name,
				'path': reqPath,
				'url': url, 
				'verb': execution.item.request.method,
				'responseCode': execution.response.code,
				'responseStatus': execution.response.status,
				'responseTime': execution.response.responseTime,
				'responseSize': execution.response.responseSize,
				'assertionsCount': 0,
				'assertionsFailed': 0
			};
		  }
		  else{
			  reqSummary = {
				'id': execution.item.id,
				'name': execution.item.name,
				'path': reqPath,
				'url': url, 
				'verb': execution.item.request.method,
				'responseCode': execution.response.code,
				'responseStatus': execution.response.status,
				'responseTime': execution.response.responseTime,
				'responseSize': execution.response.responseSize,
				'assertionsCount': execution.assertions.length,
				'assertionsFailed': 0
			};
		  }
        }
        
        reqSummary.reqParams = {};
        reqSummary.reqParams.query = execution.request.url.query;
        reqSummary.reqParams.path = [];
        execution.request.url.variable.forEach(function(variable) {
        	reqSummary.reqParams.path.push({ key: variable.id, value: variable.value } );	
        });
	/*	console.log("length after:", execution.request.header.length);
		for(var i=0; i<execution.request.header.length;i++)
		{
			console.log("Header:",execution.request.header[i].key);
			
		}
		for(var i=0; i<execution.request.header.length;i++)
		{
			if(execution.request.header[i].key==="saml")
			{
				//console.log("Header:",execution.request.header[i].key);
				execution.request.header.splice(i,2);
			}
		}
		console.log("length after:", execution.request.header.length);
		for(var i=0; i<execution.request.header.length;i++)
		{
				console.log("Header:",execution.request.header[i].key);
		}*/
		
        reqSummary.reqParams.header = execution.request.header;
		for(var i=0; i<reqSummary.reqParams.header.length;i++)
		{
			if(reqSummary.reqParams.header[i].key==="saml")
			{
				//console.log("Header:",execution.request.header[i].key);
				reqSummary.reqParams.header.splice(i,2);
			}
		}
		
        reqSummary.reqBody = {};
		if ( execution.request.body != undefined && execution.request.body.raw != undefined )
		{
			reqSummary.reqBody.raw = execution.request.body.raw;
		}
		else
		{
			reqSummary.reqBody.raw = "";
		}
        //reqSummary.reqBody.raw = execution.request.body.raw ? execution.request.body.raw : "";
        reqSummary.certInfo = {
        		key: (execution.request.certificate && execution.request.certificate.key) ? execution.request.certificate.key : "NONE",
        		cert: (execution.request.certificate && execution.request.certificate.cert) ? execution.request.certificate.cert : "NONE"
        };
        
        reqSummary.respParams = {};
        reqSummary.respParams.header = execution.response ? execution.response.header : [];
        reqSummary.respBody = {
        		raw: (execution.response && execution.response.stream && execution.response.stream.data) 
        				? Buffer.from(execution.response.stream.data).toString('utf8') 
        				: ""
        };
        
		
        if (isNaN(reqSummary.responseCode) || reqSummary.responseCode > 299 ) {
			if (indexData.totals.responseCodeSummary.hasOwnProperty(reqSummary.responseCode)) {
				indexData.totals.responseCodeSummary[reqSummary.responseCode]++;
			} else {
				indexData.totals.responseCodeSummary[reqSummary.responseCode] = 1;
			}
		}
        
        var foundCode = summary.responseCodeTotals.find(function(resp) {
        	return reqSummary.responseCode == resp.code;
        });
        if (foundCode) {
        	foundCode.count++;
        } else {
        	summary.responseCodeTotals.push({
        		code: reqSummary.responseCode,
        		status: reqSummary.responseStatus,
        		count: 1
        	});
        }
		
		var assertionSummaries = [];
		var iterationCount=1;
		if(typeof execution.assertions==="undefined")
		{
			//execution.testScript.forEach (function(assertion) {	
			var assertionSummary = {
					'type': 'error',
					'iterationCount':iterationCount++
					//'scripts': assertion.error
				}
				//if (assertion.hasOwnProperty('error')) {
					//console.log("assertion*****:", assertion.error.message);
					assertionSummary.error = 'error';
					reqSummary.assertionsFailed++;
				//} 
					assertionSummaries.push(assertionSummary);
			//});
		}
		else{
			execution.assertions.forEach (function(assertion) {	
			var assertionSummary = {
					'type': assertion.assertion,
					'iterationCount':iterationCount++
					//'scripts': assertion.error
				}
				if (assertion.hasOwnProperty('error')) {
					//console.log("assertion*****:", assertion.error.message);
					assertionSummary.error = assertion.error.message;
					reqSummary.assertionsFailed++;
				} 
				 //console.log("assertion*****:", assertionSummary.error);
					assertionSummaries.push(assertionSummary);
			});
		}
		
	/*	execution.item.event.forEach (function(assertion) {
			//console.log("assertion*****:", assertion.response);
			var rawExec = assertion.script.exec;
			rawExec.forEach(function(e, i){
				rawExec[i] = e.replace(/</g, "&lt;").replace(/>/g, "&gt;");
			});
			var assertionSummary = {
				'type': assertion.script.type,
				'scripts': rawExec
			};
			if (assertion.hasOwnProperty('error')) {
				console.log("assertion*****:", assertion.error.message);
				assertionSummary.error = assertion.error.message;
				reqSummary.assertionsFailed++;
			} 
			assertionSummaries.push(assertionSummary);
		});*/
		reqSummary.assertionSummaries = assertionSummaries;
		
		if (reqSummary.responseCode < 300 && reqSummary.assertionsFailed === 0) {
			maxTimeSuccess = (reqSummary.responseTime > maxTimeSuccess) ? reqSummary.responseTime : maxTimeSuccess;
			summary.stats.maxTimeSuccess = (reqSummary.responseTime > summary.stats.maxTimeSuccess) ? reqSummary.responseTime : summary.stats.maxTimeSuccess;
			totalSuccessResponsetime += reqSummary.responseTime;
			successResponsCount++ ;
		} else {
			maxTimeError = (reqSummary.responseTime > maxTimeError) ? reqSummary.responseTime : maxTimeError;
			summary.stats.maxTimeError = (reqSummary.responseTime > summary.stats.maxTimeError) ? reqSummary.responseTime : summary.stats.maxTimeError;
		}
		
		totalResponseTime += reqSummary.responseTime;
		responseCount++;
		
		summary.testSummaries.push(reqSummary);
		summary.stats.requestsUntested += reqSummary.assertionsCount > 0 ? 0 : 1;
		}
	});
		
	indexData.run_history[key].summary = summary;
	
	indexData.totals.stats.requestsTotal += summary.stats.requestsTotal;
	indexData.totals.stats.requestsFailed += summary.stats.requestsFailed;
	indexData.totals.stats.requestsUntested += summary.stats.requestsUntested;
	indexData.totals.stats.assertionsTotal += summary.stats.assertionsTotal;
	indexData.totals.stats.assertionsFailed += summary.stats.assertionsFailed;
	indexData.totals.stats.totalTime += summary.stats.totalTime;
	
	
});

indexData.totals.stats.maxTimeSuccess = maxTimeSuccess;
indexData.totals.stats.maxTimeError = maxTimeError;
indexData.totals.stats.avgResponsTime = (totalResponseTime / responseCount).toFixed(2);
indexData.totals.stats.avgSuccessResponsTime = (totalSuccessResponsetime / successResponsCount).toFixed(2);
indexData.totals.stats.requestsSuccessful = indexData.totals.stats.requestsTotal - indexData.totals.stats.requestsFailed;

fs.writeJsonSync(path.join(process.cwd(),"./services/",serviceName,"/results/","run_summary.json"), indexData);

console.log("totals.stats.requestsFailed:"+indexData.totals.stats.requestsFailed);

// apply index.hbs template to create index file
var source = fs.readFileSync(indexTemplate, "utf8");
console.log("creating index from template: " + indexTemplate);

var template = handlebars.compile(source);
handlebars.registerHelper('greater-than', function (a, b, opts) {
	return (a > b);
});
handlebars.registerHelper('less-than', function (a, b, opts) {
	return (a < b);
});
handlebars.registerHelper('is-req-error', function (request, opts) {
	return (request.responseCode > 299 || isNaN(request.responseCode) || request.assertionsFailed > 0 || request.assertionsCount === 0);
});
handlebars.registerHelper('is-req-success', function (request, opts) {
	return (request.assertionsFailed === 0 && request.assertionsCount > 0 && (!isNaN(request.responseCode) && request.responseCode < 300));
});
handlebars.registerHelper('is-req-untested', function (request, opts) {
	return (request.assertionsCount == 0);
});
handlebars.registerHelper('success-total', function (request) {
	return (request.requestsTotal - request.requestsFailed - request.requestsUntested);
});
handlebars.registerHelper('has-req-untested', function (request) {
	var untested = false, summary, item;
	for (summary in request) {
		for (item in summary.testSummaries) {
			if (item.assertionsCount > 0) {
				untested = true;
			}
		}
	}
	return untested;
});

handlebars.registerHelper('ifEquals', function(arg1, options) {
	return (typeof arg1 === 'undefined') ? options.fn(this) : options.inverse(this);
});

handlebars.registerHelper("log", function(something) {
  console.log(something);
});
 
result =  template(indexData);
var indexOut = path.join(process.cwd(),"./services/",serviceName,"/results/",'consolidatedresult'+i+'.html' );
console.log("writing index: " + indexOut);
fs.outputFileSync(indexOut, result);



if(i==1)
{
var runTemplate = handlebars.compile(fs.readFileSync(runTemplate, "utf8"));
}

// Object.keys(indexData.run_history).forEach(function(key) {
// 	console.log("running data for: ", key);
// 	var runData = indexData.run_history[key];
// 	runData.platform = indexData.platform;
// 	runData.runtime = indexData.runtime;
// 	runData.buildtag = indexData.buildtag;
// 	runData.jobname = indexData.jobname;
// 	runData.postmanfile = indexData.run_history[key].postmanfile;
// 	runData.envfile = indexData.run_history[key].envfile;
// 	runData.jsonoutfile = indexData.run_history[key].jsonoutfile;

	
// 	//console.log("runData: ", runData.summary.testSummaries[0].assertionSummaries);
	
// 	var outpath = runData.htmloutfile;
// 	console.log("outpath: ",outpath);
// 	var outfile = path.join(outpath);

// 	//console.log("reporting run: " + outfile);
// 	var result = runTemplate(runData);

// 	//console.log("writing run: " + outfile);
// 	fs.outputFileSync(outfile, result);
	
// });
}

// ============================================================================
// This version reads the threshold from environment variable (set by GitHub Actions)
// ============================================================================

console.log('\n==========================================');
console.log('Generating Test Summary for Email...');
console.log('==========================================');

console.log("Service name:", serviceName);
console.log("Expecting index file at:", path.join(process.cwd(), "./services/", serviceName, "/results/", projectName + ".json"));

try {
	// Read threshold from environment variable (set by GitHub Actions workflow)
	// Falls back to 95 if not set (for local testing)
	const PASS_THRESHOLD = process.env.PASS_THRESHOLD ? parseInt(process.env.PASS_THRESHOLD) : 95;

	console.log('Pass Threshold:', PASS_THRESHOLD + '%', process.env.PASS_THRESHOLD ? '(from workflow)' : '(default)');

	// Extract totals from indexData (already available in this script)
	const totals = indexData.totals.stats;

	// Calculate metrics
	const totalRequests = totals.requestsTotal;
	const passedRequests = totals.requestsSuccessful;
	const failedRequests = totals.requestsFailed;
	const passPercentage = totalRequests > 0
		? Math.round((passedRequests / totalRequests) * 100)
		: 0;

	// Create summary object for GitHub Actions
	const testResults = {
		total: totalRequests,
		passed: passedRequests,
		failed: failedRequests,
		passPercentage: passPercentage,
		threshold: PASS_THRESHOLD,  // Uses the dynamic value!
		avgResponseTime: totals.avgResponsTime,
		avgSuccessResponseTime: totals.avgSuccessResponsTime,
		maxTimeSuccess: totals.maxTimeSuccess,
		maxTimeError: totals.maxTimeError,
		totalTime: totals.totalTime,
		assertionsTotal: totals.assertionsTotal,
		assertionsFailed: totals.assertionsFailed,
		runtime: indexData.runtime
	};

	// Save to test-results.json
	const outputPath = path.join(process.cwd(), './services', serviceName, '/results/test-results.json');
	fs.writeJsonSync(outputPath, testResults, { spaces: 2 });

	console.log('\n Test Results Summary Generated');
	console.log('==========================================');
	console.log('Total Requests:', totalRequests);
	console.log('Passed:', passedRequests);
	console.log('Failed:', failedRequests);
	console.log('Pass Rate:', passPercentage + '%');
	console.log('Threshold:', PASS_THRESHOLD + '%');
	console.log('Avg Response Time:', totals.avgResponsTime + 'ms');
	console.log('==========================================');
	console.log('Summary saved to:', outputPath);

	// Exit with code 1 if below threshold
	if (passPercentage < PASS_THRESHOLD) {
		console.error('\n FAILED: Pass rate below threshold!');
		console.error('Pass Rate:', passPercentage + '%', '< Threshold:', PASS_THRESHOLD + '%');
		process.exit(1);
	} else {
		console.log('\n PASSED: Pass rate meets threshold!');
		console.log('Pass Rate:', passPercentage + '%', '>= Threshold:', PASS_THRESHOLD + '%');
	}

} catch (error) {
	console.error('\n ERROR generating test summary:', error.message);
	console.error(error.stack);
	// Don't exit with error - allow HTML report generation to complete
}