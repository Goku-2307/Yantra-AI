"use strict";
const fs=require("fs"),vm=require("vm"),assert=require("assert");
const input=JSON.parse(fs.readFileSync(0,"utf8")),context=vm.createContext({input});
vm.runInContext(fs.readFileSync("dist/app.js","utf8").split("\ninit().catch(")[0],context);
vm.runInContext(fs.readFileSync("dist/training.js","utf8"),context);
vm.runInContext("data="+fs.readFileSync("dist/data.json","utf8")+";trainingData="+fs.readFileSync("dist/training.json","utf8"),context);
const results=vm.runInContext(`({
 reports: input.reports.map(r=>localPractice(trainingData.cases[0],r.text)),
 quizzes: input.quizzes.map(q=>localGrade(trainingData.cases.find(c=>c.id===q.case),q.answers))
})`,context);
for(let i=0;i<input.reports.length;i++){
 const actual=JSON.parse(JSON.stringify(results.reports[i]));
 assert.deepStrictEqual(actual.matched_categories.sort(),input.reports[i].expected.sort(),input.reports[i].text);
 assert.strictEqual(actual.urgent,input.reports[i].urgent);
}
for(let i=0;i<input.quizzes.length;i++)assert.deepStrictEqual(JSON.parse(JSON.stringify(results.quizzes[i])),input.quizzes[i].grade);
console.log("Python-browser parity: "+input.reports.length+" symptom reports and "+input.quizzes.length+" practice rubrics passed.");
