/* eslint-disable @typescript-eslint/no-require-imports -- Utilitaire Node CommonJS. */
const fs = require('node:fs')
const path = require('node:path')
const matter = require('gray-matter')

function createAmazonComparison({slug,title,contentDir=path.join(__dirname,'../content'),now=new Date()}) {
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug||'')) throw new Error('Slug invalide : minuscules, chiffres et tirets uniquement.')
  if(typeof title!=='string'||!title.trim()) throw new Error('Le titre est obligatoire.')
  const template=matter.read(path.join(__dirname,'../docs/templates/comparatif-amazon.mdx'))
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(now)
  const data={...template.data,title:title.trim(),seoTitle:title.trim(),date:day,updated:day}
  const file=path.join(contentDir,slug+'.mdx')
  fs.writeFileSync(file,matter.stringify(template.content,data),{flag:'wx'})
  return file
}
module.exports={createAmazonComparison}
if(require.main===module) {
  try { console.log(createAmazonComparison({slug:process.argv[2],title:process.argv.slice(3).join(' ')})) }
  catch(error) { console.error(error.message);process.exitCode=1 }
}
