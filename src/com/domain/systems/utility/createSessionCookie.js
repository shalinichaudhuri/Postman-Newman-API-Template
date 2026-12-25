const { chromium } = require('playwright');
const { writeFile, readFile } = require("fs");
const path = require('path');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)); 
const myArgs = process.argv.slice(1);
const workspaceName =myArgs[1];
const env = myArgs[2];
const fileName =myArgs[3];
var workingDir = process.cwd();
const {  spawnSync } = require ('child_process');
global.responseQueue = Promise.resolve();

// console.log(require('dotenv').config({
//   path: 'env/' + workspaceName + '/.env.' + env
// })
// );

console.log(require('dotenv').config({
  path: path.join(workingDir, './env/' + workspaceName + '/.env.' + env)
})
);

var cookies;
var browser;
var context;
var page;

/*This function is used to get the session cookie from app-server */
async function LogintoApp(){
  //   exec("chrome.exe --start-maximized --remote-debugging-port=9222", (outs) => {
  //     console.log(outs);
  //   });

  // await sleep(10000); //sleep version in ja to launch the chrome
  // browser = await chromium.connectOverCDP('http://localhost:9222');
  // context = browser.contexts()[0];
  // page = context.pages()[0];
    browser = await chromium.launch({ headless: false });
    context = await browser.newContext();
   
  try {
    page = await pageAfterRetries(context, process.env.URL, "//div[text()='Login'] | //button[text()=' Login '] | //button[text()=' L̲ogin ']", 3);
    await page.waitForTimeout(5000);
    // page = await context.newPage();
    // await page.goto(process.env.URL);
    // ... Login codes ...

    //TODO- Update the credentials as part of environment variables
    await page.locator("//div[text()='Login'] | //button[text()=' Login '] | //button[text()=' L̲ogin ']").click();
    await page.locator("//input[@id='username']").fill(process.env.User);
    await page.locator("//input[@id='password']").fill(process.env.Password);
    await page.locator("//input[@id='kc-login']").click({timeout:5000});
    await page.waitForLoadState();
    cookies = await context.cookies();
    

    
  } catch (err) {
    throw new Error(err.message);
  }
}
async function pageAfterRetries (context, url, locator, maxRetries)  {
  if (!maxRetries) return;

  const page = await context.newPage();
  await page.goto(process.env.URL);
  await page.waitForTimeout(5000);
  var count = await page.locator(locator).count();
  if (count == 0 ) {
      // Retry if this happens
      await page.close();
      return pageAfterRetries(context, url, locator, maxRetries - 1);
  }
  else if (count == 3){
    process.exit(1);
  }
  return page;
}
async function getSessionCookie(){
// Get cookies from the current context


console.log('Cookies after logging in:', cookies);
var JSESSIONID = cookies.find(cookie => cookie.name === 'JSESSIONID');
console.log(JSESSIONID.value);
JSESSIONID = JSESSIONID.value;
console.log("Cookie is set to "+ JSESSIONID);
return JSESSIONID;
}

async function getStickySessionCookie(){
 var  sticky_session_Cookie = cookies.find(cookie => cookie.name === process.env.stickysessioncookieName);
    console.log(sticky_session_Cookie.value);
    sticky_session_Cookie = sticky_session_Cookie.value;
    console.log("Sticky session cookie is set to "+ sticky_session_Cookie);
  return sticky_session_Cookie;

}
/* update the global environment file with token value */

async function updateGlobalFileWithtokenValue(session_cookie, sticky_Session){

  var workingDir = process.cwd();
  console.log("Working directory", workingDir);
  const filePath = path.join(workingDir, "./global_environment/workspace.postman_globals_cookie.json");
   readFile(filePath, async (error, global_data) => {
    if (error) {
        console.log(error);
        return;
    }
    console.log(global_data)
    const parsedData = JSON.parse(global_data);
    
    // updating name in json file
    parsedData.values[0].value = session_cookie;
    parsedData.values[1].value = sticky_Session;
    
   writeFile(filePath, JSON.stringify(parsedData, null, 2), (err) => {
      if (err) {
        console.log("Failed to write updated data to file");
        return;
      }
      console.log("Updated file successfully");
    });
  });
  }

/* This is the main function */
async function appToken(){
    await updateGlobalFileWithtokenValue("","");
     await LogintoApp();
     var sessionCookie= await getSessionCookie();
     var stick_session= await getStickySessionCookie();
     await updateGlobalFileWithtokenValue(sessionCookie,stick_session);
     await new Promise(r => setTimeout(r, 5000)); 
     spawnSync("node" + " runner/execution.js " + workspaceName +" " + env + " "+ fileName, [], { shell: true, stdio: 'inherit' });
  
     await new Promise(r => setTimeout(r, 5000)); 
     await browser.close();
  

}
appToken();

