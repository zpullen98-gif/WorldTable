// Service changes in the 31 December chef sheets. Preserve the old records and their IDs.
export function decemberDinner(model) {
 model.card.menusReadOn = '2026-12-31';
 const dish = name => model.dishes.find(d => d.name === name);
 const tasting = model.tastings.find(t => t.name === 'Dinner Tasting Menu');
 const old = tasting.courses;
 const archive = ['Roasted Rohan Duck Breast','Redfish Bouillabaisse','Blackened Tofu','Creole Hanger Steak','Swordfish Grenobloise'];
 for (const name of archive) dish(name).section = 'Past menu items';
 dish('Blackened Tofu').serviceNote = 'Past preparation. Offer a vegetarian option verbally after checking today’s dish and restrictions with the chef. ' + dish('Blackened Tofu').serviceNote;
 const shank = dish('Lamb Shank en Croûte');
 shank.section = 'Entrées';
 shank.serviceNote = 'The entrée is the shank in puff pastry. Course three on the tasting is the herb-crusted chop. Check the pastry and jus for dairy and cross-contact. ' + shank.serviceNote;
 const menu = ['Bloody Bull Oysters','Tuna Crudo','Lamb and Celeriac','Dark Chocolate Crémeux'];
 Object.assign(tasting,{
  price:'', supplement:'', line:'Four courses. Confirm the price and wine arrangement at lineup.',
  courses:menu.map((name,i)=>({label:old[i].label,dishes:[name],printed:[dish(name).description]})),
  note:'The third course is the lamb chop with celeriac. Confirm the first two garnishes and the chocolate finish against today’s plate. The dish cards suggest glasses and bottles for study. Confirm the price, any pairing supplement, wines and measures before quoting. Ask the chef for today’s verbal vegetarian option.'
 });
 for (const c of old) {
  const w = model.wines.find(w=>w.name===c.pour);
  if (!w) throw Error(c.pour);
  if (model.tastings.some(t=>t.courses.some(row=>row.pour===c.pour))) {
   w.meals = w.meals.filter(x=>x!=='Dinner tasting');
   w.parts.technique = 'traditional method Brut, breakfast tasting';
   w.parts.sides = 'yolk and hollandaise at breakfast';
   w.goesWith = 'Eggs Hussarde at breakfast. The acidity refreshes after the hollandaise.';
   w.why = 'Dry Champagne with bright apple fruit refreshes after rich egg yolk and sauce.';
   w.serviceNote = 'Breakfast tasting. Check the open cuvée and vintage. The previous dinner pairing sheet is historical.';
   w.lines.s10 = 'With the Hussarde, a dry Champagne with a crisp apple finish and a light toast note.';
   w.lines.s20 = 'I’d pour Charles Lafitte Brut for you. It brings crisp apple and fine bubbles to the rich yolk and hollandaise, with a little toast on the finish.';
   w.lines.s45 = 'With Eggs Hussarde I like Charles Lafitte Brut. It is a dry Champagne with crisp apple and a touch of honey on the nose. The bubbles refresh the palate after the egg and rich sauce, while that little bit of fruit makes a lovely contrast with the savory flavors. I like the way the apple lingers after the sauce and gives the next bite a clean start.';
   w.lines.sale='Charles Lafitte Brut has crisp apple fruit, a toasty edge and a dry finish. It accompanies Eggs Hussarde on the Traditional Breakfast.';
   w.kept[0].a='Show the label, confirm the breakfast pairing and use a tulip. Keep the bottle cold and stoppered. Pour the listed four ounces just before the eggs arrive. Say “Charles Lafitte Brut brings crisp apple and a fresh finish to your eggs.” Check separate orders with the wine director.';
   w.kept[1].a='Explain the included breakfast pour when the guest orders the Traditional Breakfast. “I like this crisp Champagne with the rich hollandaise and soft yolk.” For someone ordering separately, offer the house Champagne from the glass list after checking the price. Keep a fresh tulip ready as the egg course approaches.';
   w.kept[2].a=w.kept[2].a.replace('both of our tasting menus','the Traditional Breakfast').replace(/; on the dinner tasting[^.]+\./,'.');
   w.kept[3].a=w.kept[3].a.replace('the tastings','the breakfast tasting');
   w.kept[4].a='The previous pairing sheet described crisp apple and honey with the oyster course. Confirm tonight’s arrangements separately.';
   w.kept[6].a=w.why;
  } else {
   w.section = 'Past tasting pours';
   delete w.keys;
   w.serviceNote = 'Previous dinner pairing. Check the current wine programme at lineup. '+w.serviceNote;
  }
 }
 const fix = (obj,fn) => {
  for(const [key,v] of Object.entries(obj)) {
   if(typeof v==='string') obj[key]=fn(v);
   else if(v && typeof v==='object') fix(v,fn);
  }
 };
 const red = dish('Redfish en Papillote');
 red.serviceNote = 'Fish and shellfish (Louisiana crab). Confirm today’s fish, all garnishes, cross-contact and whether the hot parcel opens at the table. Check any nut restriction with the chef.';
 red.parts.taste='bright tomato, mild olives and chewy sorghum';
 red.bottles.value.why='Godello has a saline finish for the olives and texture for the grain.';
 red.bottles.value.sayIt='With the papillote I like Raúl Pérez Godello for its soft texture and a fresh finish with the olives.';
 fix(red,s=>s.replace('olives, tomato and Marcona almonds','olives, tomato and sorghum').replace('Marcona almonds and sorghum, a chewy, nutty grain, add texture.', 'Sorghum adds a gentle chew.').replace(/, Marcona almonds/gi,'').replace(' alongside the almonds','').replace('The almonds’ nutty crunch gives the finish a little savory depth.', 'The grain adds texture and the tomato brightens the finish.'));
 const bull=dish(menu[0]);
 bull.serviceNote=bull.serviceNote.split('On the dinner tasting')[0].trim()+' Confirm today’s garnish on course one.';
 const tuna=dish(menu[1]);
 tuna.pairing.serve=tuna.pairing.serve.split(' On the Dinner')[0];
 tuna.serviceNote='Fish (raw tuna). Check today’s garnishes and advisory. '+tuna.serviceNote;
 const cocoa=dish(menu[3]);
 cocoa.serviceNote='Previous menu also listed pistachios (tree nuts). Confirm the garnish, gelatine and all allergy information for course four. '+cocoa.serviceNote;
 cocoa.pairing.second='Royal Tokaji ‘Late Harvest’ Tokaji 2019';
 cocoa.pairing.secondWhy='If lemon oil leads and the cream is less intense, try apricot and acidity. Check sweetness against the chocolate first.';
 cocoa.pairing.sayIt='I’d pair the chocolate with Chapoutier Banyuls. Its dark fruit and cocoa bring out the richness of the cream.';
 cocoa.pairing.whyThisWine='A fortified Grenache with sweetness and dark fruit can stand up to the dense cream. A dry red risks tasting austere after the chocolate.';
 cocoa.pairing.palate='Taste the cream and the nibs separately. Sweetness in the wine softens the bitter edge of the nibs. Dark fruit gives contrast, and cocoa links the two. Check the sweetness again if the garnish changes.';
 cocoa.pairing.why='The cocoa in Banyuls echoes chocolate and its sweetness balances the bitter nibs.';
 for (const d of [tuna,cocoa]) fix(d,s=>s.replace(/Fall (2026 )?tasting/g,'dinner tasting'));
 for(const d of model.dishes) {
  if(/^Past/.test(d.section)||!d.pairing)continue;
  if(d.pairing.wine==='Domaine La Tour Vieille Banyuls Reserva NV'){
   d.pairing.wine='M. Chapoutier Banyuls 2012';
   d.pairing.serve='Check availability for this meal and confirm the measure. Offer slightly cool in a dessert glass before the dish arrives.';
   fix(d,s=>s.replace(/(?:The )?Banyuls is the dinner tasting[^.]+\./gi,'Check today’s Chapoutier Banyuls with the sommelier.'));
  }
  if(d.pairing.second==='Domaine La Tour Vieille Banyuls Reserva NV'){
   d.pairing.second='Niepoort Colheita Port 1997 (375 ml)';
   d.pairing.secondWhy='A half bottle for the table. Tawny Port follows the caramel and toasted nuts.';
  }
 }
 // Preserve producer descriptions in the middle of the longer pitch.
 // The opening and closing bites must match the current dish.
 const matches = [
  [/swordfish|grenobloise|redfish bouillabaisse/i,'Gulf Fish Amandine','the fish with its preserved lemon butter and Marcona almonds','The texture meets the butter and the fresh finish brings out the lemon.'],
  [/blackened tofu|\btofu\b/i,'Maggie’s Mushrooms','the earthy mushrooms and their savory depth','I like the way the fruit stays clear after the savory mushrooms.'],
  [/rohan duck breast|roasted duck.*satsuma/i,'Lamb and Celeriac','the lamb chop with its herb crust and tender celery root','The freshness lifts the jus and the savory notes follow the herbs.'],
  [/creole hanger steak|hanger steak.*(?:chili|creole spice)/i,'Beef Fillet','the tender filet if you like a red with a little depth','I’ll check the sauce so the wine still leaves room for the delicate beef.']
 ];
 const find = s => matches.find(([re])=>re.test(s||''));
 for(const w of model.wines.filter(w=>!/^Past/.test(w.section))) {
  const L=w.lines;
  const match=/creole-spiced|béarnaise/i.test(L.s45)?null:find(L.s45);
  if(match) {
   const [,name,opening,closing]=match;
   const core=L.s45.slice(L.s45.indexOf('I would'),L.s45.lastIndexOf('. ')+1);
   if(core.startsWith('I would'))L.s45='You have '+opening+'. '+core.replace('easy with the chili crisp','gentle with lean beef').replace('meet the Creole spice on the crust','bring out the beef')+' '+closing;
   const short = name==='Beef Fillet'?'filet':name==='Lamb and Celeriac'?'lamb chop':name==='Gulf Fish Amandine'?'amandine':'mushrooms';
   L.s10=L.s10.replace(/(?:Creole[- ](?:spiced )?)?hanger steak|blackened tofu|swordfish(?: grenobloise)?|(?:roasted )?(?:rohan )?duck\b(?: breast)?/ig,short);
   const offer=L.s20.match(/I would [^.]+/);
   if(offer) {
    const middle=offer[0]+'.';
    L.s20='With your '+short+', '+middle+' '+closing;
    if(L.s20.split(/\s+/).length>49 || middle.split(/\s+/).length>22) L.s20='I like this with your '+short+'. '+middle+' '+closing;
   }
  }
  const sale=find(L.sale);
  if(sale) {
   const start=L.sale.split(/\. (?=It is |Offer |For |With |I |This |The |Pair )/)[0].replace(/\.$/,'');
   const line='Consider it with '+sale[1]+' and check the preparation before offering it.';
   L.sale=(!find(start)&&start.split(/\s+/).length<31?start:w.name+' offers '+w.taste.split(/[,;]/).slice(0,2).join(','))+'. '+line;
  }
  for (const key of ['goesWith','guest','pairs','serviceNote','why','sayIt','serve']) {
   const hit=find(w[key]);
   if(!hit)continue;
   if(key==='guest'||key==='sayIt')w[key]=L.s20;
   else if(key==='serviceNote') w[key]='Current suggestion: '+hit[1]+'. Check availability, vintage and price at lineup. Earlier pairing notes refer to the previous menu.';
   else if(key==='serve')w[key]=w[key].replace(/[^.]*?(?:swordfish|blackened tofu|creole hanger steak|rohan duck breast|redfish bouillabaisse)[^.]*\./ig,' Check the current dish before service.');
   else w[key]=hit[1]+'. Look for '+w.taste+'. '+hit[3];
  }
  if(w.parts)for(const key of Object.keys(w.parts)) {
   const hit=find(w.parts[key]);
   if(hit)w.parts[key]=hit[1]+', confirm the current garnish';
  }
  if(w.name.includes('La Crau')&&w.name.includes('2014'))w.parts.sides='lamb shank with spiced jus';
 }
 for (const item of model.dishes.concat(model.cocktails)) {
  if(/^Past/.test(item.section))continue;
  fix(item,s=>s.replace(', nor the rice grits under the dinner Blackened Tofu','')
   .replace('the Blackened Tofu or the Redfish en Papillote','the Scallop Vadouvan or the Redfish en Papillote')
   .replace('It also suits the Blackened Tofu, once I know how they are cooked.','I can ask how the kitchen prepares the mushrooms tonight.')
   .replace(/Creole Hanger Steak/gi,'beef filet')
   .replace(/Blackened Tofu/g,'former tofu dish'));
 }
 // Keep scenario identifiers (derived from titles) stable for saved practice.
 const scene=(title,you,principle,items,guest)=>{
  const s=model.scenarios.find(s=>s.title===title);
  Object.assign(s,{you,principle,items,...guest&&{guest}});
 };
 scene('Vegetarian at dinner','Let me check today’s vegetarian option with the chef. Would you like me to check eggs and dairy as well? I’ll ask about the stock, cooking fats and how the vegetables are prepared.','Offer the verbal option after checking the whole preparation with the kitchen.',['Smoked Cauliflower','Fried Artichokes']);
 scene('Is the tofu vegan?','That preparation has left the printed menu. I’ll check what the kitchen can offer tonight and ask about stocks, butter, eggs and shared equipment.','A verbal vegetarian option needs a separate check for a vegan guest.',[],'I remember the tofu. Is there a vegan option tonight?');
 scene('A filet at dinner','We have a beef filet for dinner. I’ll confirm the portion, price, sauce and sides. If you’re sharing, we also have the roasted Chateaubriand.','Confirm tonight’s individual cut before comparing it with the tenderloin for two.',['Beef Fillet','Roasted Chateaubriand']);
 scene('Is the wine pairing worth it?','I’ll check tonight’s pairing and price first. If you want two glasses, I’d start with something bright for the seafood and move to Pinot Noir for the lamb chop. Would you enjoy a sweet red with the chocolate?','Confirm measures and supplement. The four course sheet lists food only.',menu);
 scene('Duck, but cooked through','The duck has left the dinner tasting. The third course is an herb-crusted chop with celery root. I’ll ask the kitchen which temperatures they can offer.','Clarify the cut and cooking preference before making a promise.',[menu[2]],'Can you cook the duck on the tasting all the way through?');
 for(const s of model.scenarios){
  for(const key of ['guest','you','principle'])s[key]=s[key].replace('a tasting runs five courses','the dinner tasting runs four courses').replace(/(?:Creole )?hanger steak(?! at breakfast)/gi,'beef filet').replace('the Durban with the steak','the Moulin d’Issan with the filet');
  if(s.items)s.items=s.items.map(n=>n==='Creole Hanger Steak'?'Beef Fillet':n);
 }
 Object.assign(model.mustKnows.find(k=>k.title.startsWith('Dinner Tasting Menu,')),{displayTitle:'Dinner Tasting Menu',body:tasting.note+' '+menu.join(', ')+'.'});
 model.mustKnows.find(k=>k.title==='Season & dates').body='The dinner changes of 31 December supersede the earlier tasting and dinner pages. Check current prices, plates and wine arrangements at lineup.';
 for(const x of model.terms){
  if(x.term==='Marcona')x.toGuest='A round Spanish almond, sweet and buttery. Look for it on the amandine both as almonds and as crumble, and in the omelette gremolata.';
  if(['Shiitake','Tien Dat','Rice grits','Chili crisp','Pepita','Paul Hobbs','La Tour Vieille'].includes(x.term)&&/tofu|hanger|tasting/i.test(x.toGuest))x.toGuest='Previous menu. '+x.toGuest;
 }
 for(const a of model.asks){
  if(a.question.startsWith('What is the price of the four-course')) continue;
  if(/dinner tasting|dinner pairing wines|rohan duck breast|redfish bouillabaisse|creole hanger steak|blackened tofu|swordfish grenobloise/i.test(a.question)||a.items.some(n=>archive.includes(n)||old.slice(1).some(c=>c.pour===n)))a.moot=Date.parse('2026-12-29T06:15:00.001Z');
 }
 fix(shank,s=>s.replace('what is new this fall','about the dinner entrées').replace('the lamb on our Fall 2026 dinner menu','the braised lamb on our dinner menu'));
 const legacy=/swordfish|grenobloise|\btofu\b|rohan duck breast|redfish bouillabaisse|dinner hanger|creole hanger|chili crisp|pepita persillade|satsuma|dinner tasting|dinner pairing wines/i;
 for(const w of model.wines.filter(w=>!/^Past/.test(w.section))) {
  if(w.name.includes('Carbonnieux'))fix(w,s=>s.replace('roundness meets the almonds and olives','roundness meets the sorghum and olives').replace('sorghum, Marcona almonds, olives','sorghum, olives').replace('body meets the almonds','body meets the sorghum'));
  if(w.name.includes('Pazo das'))fix(w,s=>s.replace('olives and tomato, Marcona almonds','olives, tomato and sorghum'));
  if(w.parts?.sides) {
   const side=w.parts.sides;
   if(/satsuma/i.test(side)) w.parts.sides='lamb chop, celeriac fondant and jus';
   if(/chili crisp|chilli crisp/i.test(side))w.parts.sides='braised lamb and spiced jus';
   if(/crab claws.*capers/i.test(side)) w.parts.sides='oysters, bacon crumb, crab claws and amandine';
  }
  w.lines.s10=w.lines.s10.replace(/your tofu/i,'your mushrooms');
  if(/Godello/.test(w.name)&&/Ultreia/.test(w.name)) {
   fix(w,s=>s.replace('Salt and almond in the dish want a white with the same notes','Salty olives and sweet crab call for a textured white')
    .replace('Marcona almonds and Castelvetrano','sorghum and Castelvetrano')
    .replaceAll('and the Marcona almonds','and the crab').replaceAll('and Marcona almonds','and sweet crab')
    .replaceAll('olives and almonds','olives and crab').replaceAll('olives and the almonds','olives and the tomato')
    .replaceAll('Olives, almonds and fish','Olives, crab and fish').replaceAll('olives, almonds, fish','olives, crab, fish'));
  }
  fix(w,s=>s.replace('the Marcona almonds on the papillote','the olives in the papillote'));
  // Flag the older examples on the fixed study questions.
  for(const k of [...w.kept]) {
   if(!legacy.test(k.a)||/^What did/.test(k.q))continue;
   if(!['Tell me about it.','How do I sell it?','What do guests ask?','How do I pour it?','What should I watch for?'].includes(k.q))continue;
   // Keep the detailed cellar education intact and flag old food matches as historical.
   k.a=k.a.replace(/^(Asked: |Answer: )?/,(v)=>v+'Previous menu. ');
  }
 }
 for(const m of model.mixUps) {
  m.difference=m.difference.replace('sorghum and Marcona almonds','sorghum');
  if(m.b==='Creole Hanger Steak'){
   m.difference='The breakfast and lunch steak remains hanger. The former dinner hanger is archived. Dinner now offers beef fillet.';
   m.ask='Are you looking at the daytime steak with egg or the dinner fillet?';
  } else if(/Sylvaner|fifth pour|dinner tasting|chili crisp|swordfish|rohan duck breast/i.test(m.ask+' '+m.difference)) {
   m.difference='Earlier menus. '+m.difference;
   m.ask='Which service is the guest remembering? Confirm the current menu and wine list before quoting.';
  }
 }
 model.mixUps.push({a:'Lamb Shank en Croûte',b:'Lamb and Celeriac',difference:'The entrée is shank daube in puff pastry, with star anise, orange and cinnamon in the jus. The third tasting course is a single herb-crusted chop with celeriac fondant and lamb jus.',ask:'Would you prefer the rich braised shank in pastry or the chop on the four-course tasting?'});
 model.mixUps.push({a:'Redfish en Papillote',b:'Gulf Fish Amandine',difference:'The banana leaf parcel has crab, sorghum, olives and tomato. The amandine has preserved lemon butter, Marcona almonds and almond crumble. Confirm the fish and any restrictions with the kitchen.',ask:'Do you prefer the steamed parcel or the fillet with preserved lemon butter?'});
 fix(dish('Creole-Spiced Hanger Steak'),s=>s.replace('dinner beef filet, $45, which has broccolini, persillade and chili crisp and no egg','dinner beef filet, whose price, sauce and accompaniments need checking with the kitchen'));
 fix(dish('Maggie’s Mushrooms'),s=>s.replace('and with the former tofu dish once the kitchen confirms how the mushrooms are cooked','and with the lamb chop if the kitchen confirms a separate side is available'));
 for(const s of model.scenarios) {
  s.you=s.you.replace('the dinner tasting is $80 for five courses, with a $120 wine pairing','the dinner tasting runs four courses. I’ll check tonight’s price and wine options').replace("it's poured for the tasting and isn't on the glass list","I’ll check whether that earlier tasting wine can be poured separately");
 }
 model.mustKnows.push({title:'Dinner changes and vegetarian requests',body:'Offer the vegetarian option verbally. Ask the chef for today’s ingredients and preparation before recommending it. Confirm the fillet preparation and fish species. The amandine has almonds and almond crumble. The papillote has changed, so refer restrictions to the kitchen.'});
}
