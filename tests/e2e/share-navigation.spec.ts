import {test, expect} from '@playwright/test';
import {caseStudyProjects} from '../fixtures/case-study-projects';

test('Collection, reader and supporting pages replace social cards as the visitor navigates', async ({page}) => {
  await page.route('**/api/projects', r=>r.fulfill({json:caseStudyProjects}));
  await page.route('**/api/projects/*', r=>{
    const slug=new URL(r.request().url()).pathname.split('/').pop();
    return r.fulfill({json:caseStudyProjects.find(p=>p.slug===slug)??null});
  });
  await page.route('**/api/profile',r=>r.fulfill({json:{name:'Mahmoud Hussein Abdul Ghani',socials:[],focusAreas:[]}}));
  await page.route('**/api/site-content',r=>r.fulfill({json:[]}));
  await page.emulateMedia({reducedMotion:'reduce'});
  const meta=(name:string)=>page.locator('meta['+(name.startsWith('og:')?'property':'name')+'="'+name+'"]');
  const url='https://mahmoud-portfolio-omega.vercel.app';
  async function card(path:string, jpg:string) {
    await expect(meta('og:url')).toHaveAttribute('content',url+path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',url+path);
    for(const name of ['twitter:image','og:image']) {
      await expect(meta(name)).toHaveCount(1);
      await expect(meta(name)).toHaveAttribute('content',url+'/share-cards/v1/'+jpg+'.jpg');
    }
  }
  await page.goto('/?project=lobby&utm_source=feed');
  await card('/projects/lobby','lobby');
  await page.getByRole('link',{name:'Open case study',exact:true}).click();
  await card('/projects/lobby','lobby');
  await expect(page.locator('.case-heading h1')).toHaveText('Lobby');
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Projects',exact:true}).click();
  await card('/projects','collection');
  await page.goBack(); await card('/projects/lobby','lobby');
  await page.goto('/not-a-public-portfolio-route');
  await expect(meta('robots')).toHaveAttribute('content','noindex, nofollow');
  await expect(meta('og:image')).toHaveCount(0);
});
