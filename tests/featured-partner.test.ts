import test from "node:test";
import assert from "node:assert/strict";
import { FEATURED_PARTNER, coversCampaign, isFeaturedPartnerActive } from "../src/lib/featured-partner";

const campaign = { ...FEATURED_PARTNER, active:true, id:"demo", brandName:"Test", merchant:"test", logo:"/images/test.webp", amount:"10 %", title:"Exemple", conditions:"En ligne", startsAt:"2026-12-01T00:00:00Z", endsAt:"2026-12-15T00:00:00Z", primaryCtaHref:"/go/test" };
test("Visibilité du coupon selon la campagne",()=>{
  const now = new Date("2026-12-12");
  assert.ok(isFeaturedPartnerActive(campaign,now));
  for (const change of [{active:false},{logo:""},{startsAt:"incorrect"},{primaryCtaHref:"https://example.org"},{endsAt:"2026-12-10"}])
    assert.equal(isFeaturedPartnerActive({...campaign,...change},now),false);
});
test("La redirection doit couvrir toute la campagne",()=>{
  const url = "https://example.org";
  assert.ok(coversCampaign(campaign,{url}));
  assert.equal(coversCampaign(campaign),false);
  assert.equal(coversCampaign(campaign,{url,endsAt:"2026-12-10"}),false);
});
