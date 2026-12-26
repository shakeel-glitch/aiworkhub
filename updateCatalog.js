import fs from 'fs';

let content = fs.readFileSync('src/data/externalJobsCatalog.ts', 'utf8');

// Replace storage keys
content = content.replace(/aiwh_external_jobs_feed_v\d+/g, 'aiwh_external_jobs_feed_v6');
content = content.replace(/aiwh_last_sync_date_v\d+/g, 'aiwh_last_sync_date_v6');

// Replace broken Outlier URLs
content = content.replace(/https:\/\/outlier\.ai\/expert-onboarding/g, 'https://app.outlier.ai/opportunities/4705636005');
content = content.replace(/'https:\/\/outlier\.ai'/g, "'https://app.outlier.ai/opportunities/4705636005'");

// Replace Alignerr root
content = content.replace(/'https:\/\/alignerr\.com'/g, "'https://app.alignerr.com'");

// Replace CrowdGen root
content = content.replace(/'https:\/\/crowdgen\.com'/g, "'https://app.crowdgen.com'");

// Replace OneForma root
content = content.replace(/'https:\/\/jobs\.oneforma\.com'/g, "'https://my.oneforma.com'");
content = content.replace(/'https:\/\/oneforma\.com'/g, "'https://my.oneforma.com'");

// Replace DataForce root
content = content.replace(/'https:\/\/www\.transperfect\.com\/dataforce'/g, "'https://dataforcecommunity.transperfect.com'");

// Replace Invisible root
content = content.replace(/'https:\/\/invisible\.co\/careers'/g, "'https://invisibletech.ai/careers'");

// Replace Scale root
content = content.replace(/'https:\/\/scale\.com\/careers'/g, "'https://job-boards.greenhouse.io/scaleai'");

// Replace Turing root
content = content.replace(/'https:\/\/turing\.com'/g, "'https://www.turing.com/jobs'");

fs.writeFileSync('src/data/externalJobsCatalog.ts', content, 'utf8');
console.log('Successfully updated canonical URLs and bumped cache to v6 in externalJobsCatalog.ts');
