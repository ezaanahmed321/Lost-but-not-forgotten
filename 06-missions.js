/* ---------- MISSIONS ---------- */
const MISSIONS=[
{id:'m1',n:1,title:'OPERATION BEAGLE',tag:'Mars · 2003 → 2015',seq:true,
 brief:'Christmas Day, 2003. ESA\'s little lander Beagle 2 dropped toward Isidis Planitia — and was never heard from again. In January 2015, NASA\'s HiRISE camera found it sitting on the surface, intact, with panels only partly open. It was never lost. It was waiting. Fly to Mars, recover Beagle 2, and bring it home.',
 intro:[['HOUSTON','Recovery Pilot, you are cleared for launch. Twelve years that little lander sat there, waiting for someone to look.'],['HOUSTON','Hold W to lift off. Get above 500 units, then set course for Mars — Isidis Planitia.']],
 obj:[{id:'launch',t:'Launch from Earth (climb above 500 u)',ev:'launch'},{id:'beagle',t:'Recover Beagle 2 on Mars (press E within 100 u)',ev:'collect:beagle2',tgt:'beagle2'},{id:'home',t:'Land safely on Earth (< 5 m/s) with Beagle 2',ev:'home',tgt:'earth'}],
 done:[['HOUSTON','Beagle 2 is home. The team that built it is on the phone. Professor Pillinger never lived to see this day, pilot — but you brought it back for him.']],reward:{score:2000,perk:'cells',txt:'Efficient fuel cells · fuel use −15%'}},
{id:'m2',n:2,title:'TRANQUILITY',tag:'Moon · 1969 · 1970',
 brief:'July 20, 1969: the Eagle\'s descent stage was left on the Moon, still standing where it landed. A year later the Soviet rover Lunokhod 1 trundled across the Sea of Rains for eleven months, then fell silent — until NASA\'s LRO found it in 2010 and scientists bounced a laser off its reflector. Pay your respects to both.',
 intro:[['HOUSTON','Two machines on the Moon. One whose footprints are still there because there\'s no wind. One that sat silent for thirty-nine years.']],
 obj:[{id:'near',t:'Approach Tranquility Base on the Moon',ev:'near:apollo11:700',tgt:'apollo11'},{id:'a11',t:'Honor Apollo 11\'s descent stage',ev:'collect:apollo11',tgt:'apollo11'},{id:'luno',t:'Recover Lunokhod 1 in the Sea of Rains',ev:'collect:lunokhod1',tgt:'lunokhod1'}],
 done:[['HOUSTON','Two nations. Two machines. One Moon. Thank you for visiting them.']],reward:{score:1500,perk:'armor',txt:'Reinforced hull · impact damage −20%'}},
{id:'m3',n:3,title:'THE GRAVEYARD OF MARS',tag:'Mars · 1993 – 2016',
 brief:'Mars has swallowed more spacecraft than any other planet. Mars Observer (1993), Mars Polar Lander and Mars Climate Orbiter (1999), ESA\'s Schiaparelli (2016) — each one a lesson written in loss. Gather what remains. Each failure taught us how to land the rovers that work today.',
 intro:[['HOUSTON','Each of these failures taught us something. Climate Orbiter: check your units. Polar Lander: check your sensors. They are why Perseverance is alive.']],
 obj:[{id:'mpl',t:'Recover Mars Polar Lander (south pole)',ev:'collect:mpl',tgt:'mpl'},{id:'mco',t:'Recover Mars Climate Orbiter (low Mars orbit)',ev:'collect:mco',tgt:'mco'},{id:'sch',t:'Recover Schiaparelli (Meridiani Planum)',ev:'collect:schiaparelli',tgt:'schiaparelli'},{id:'mob',t:'Recover Mars Observer (high Mars orbit)',ev:'collect:marsobs',tgt:'marsobs'}],
 done:[['HOUSTON','Four failures, and every one made the next landing safer. That is what \'lost\' really means: the price of getting it right later.']],reward:{score:2500,perk:'thrust',txt:'Tuned thrusters · +15% acceleration'}},
{id:'m4',n:4,title:'THE VOYAGERS',tag:'Interstellar space · 1977',
 brief:'Launched in 1977 to take advantage of a once-in-175-years planetary alignment, Voyager 1 and 2 each carry a Golden Record: greetings in 55 languages, whale song, a mother\'s first words to her baby. Both are now beyond the Sun\'s influence, whispering home with less power every year. Go and sit with them.',
 intro:[['HOUSTON','They are further from home than anything humans ever built. Still talking. Still trying.']],
 obj:[{id:'v1',t:'Visit Voyager 1',ev:'collect:voyager1',tgt:'voyager1'},{id:'v2',t:'Visit Voyager 2',ev:'collect:voyager2',tgt:'voyager2'}],
 done:[['HOUSTON','Two little spacecraft, carrying us. We should all try to be that brave.']],reward:{score:2500,perk:'scanner',txt:'Long-range scanner · radar range ×2'}},
{id:'m5',n:5,title:'THE HEART OF THE GALAXY',tag:'Sagittarius A* · 26,670 light-years',
 brief:'Every star in the Milky Way orbits a monster: Sagittarius A*, 4.3 million times the mass of the Sun. Light cannot leave it. Time slows near it. Open the hyperdrive, cross 26,670 light-years, plant the Memorial Beacon, and upload the Archive: the last signal of every machine you have recovered, broadcast from the heart of the galaxy.',
 intro:[['HOUSTON','Hyperdrive core is warm. Fifty thousand light-years a second — that\'s how fast you\'ll move. It will still take a moment to cross the galaxy.'],['HOUSTON','Keep your distance from the horizon. The clock runs slower the closer you get.']],
 obj:[{id:'go',t:'Hyperdrive to Sagittarius A* (press H)',ev:'visit:sgra',tgt:'sgra'},{id:'near',t:'Approach within 40,000 u of the black hole',ev:'near:sgra:40000',tgt:'sgra'},{id:'dep',t:'Deploy the Memorial Beacon (press E; needs 6 archived signals)',ev:'deploy:memorial',tgt:'memorial'}],
 done:[['HOUSTON','The beacon is lit. Every name on it will outlast this mission. Come home, pilot.']],reward:{score:4000,perk:'hyper',txt:'Hyperdrive coils tuned · cooldown −35%'}},
{id:'m6',n:6,title:'THE PIONEERS',tag:'Deep space · 1972 · 1973',
 brief:'Pioneer 10 flew through the asteroid belt and past Jupiter; its last faint signal arrived on January 23, 2003. Pioneer 11 followed to Saturn and fell silent in 1995. Each carries a plaque designed by Carl Sagan, Frank Drake and Linda Salzman Sagan: a man, a woman, and a map to home.',
 intro:[['HOUSTON','They went where nothing had gone before. Nobody told them whether it was possible.']],
 obj:[{id:'p10',t:'Recover Pioneer 10',ev:'collect:pioneer10',tgt:'pioneer10'},{id:'p11',t:'Recover Pioneer 11',ev:'collect:pioneer11',tgt:'pioneer11'}],
 done:[['HOUSTON','Pioneers are the ones who go first and don\'t come back. Thank you for going back for them.']],reward:{score:2000,txt:'Pioneer plaque added to the memorial'}},
{id:'m7',n:7,title:'PHILAE\'S LAST LIGHT',tag:'Comet 67P · 2014 – 2016',
 brief:'ESA\'s Rosetta spent two years beside comet 67P. Its lander Philae bounced twice and wedged itself in the shadows, where the Sun could hardly reach its panels. It sent data until July 2015 — and was found, in a crevice, by Rosetta\'s camera in September 2016. Rosetta then joined it on the surface.',
 intro:[['HOUSTON','Mind the gravity. The comet barely has any — one hard thrust and you\'ll leave it behind.']],
 obj:[{id:'near',t:'Fly to comet 67P (main belt, ~21,500 u from the Sun)',ev:'near:comet67p:900',tgt:'comet67p'},{id:'ph',t:'Recover Philae',ev:'collect:philae',tgt:'philae'}],
 done:[['HOUSTON','Rosetta stayed. Philae kept trying. You made sure someone knew.']],reward:{score:2500,txt:'+ ice-mining unlocked: land on icy bodies to refuel'}},
{id:'m8',n:8,title:'SILENT ORBITS',tag:'Earth · 1958 – 2004',
 brief:'Vanguard 1, launched in 1958, is the oldest human-made object still in orbit — silent since 1964. Skylab, America\'s first station, fell in 1979. Genesis brought home the Sun\'s breath in 2004, and its parachute failed. Visit all three before the Earth forgets.',
 intro:[['HOUSTON','Low Earth orbit is crowded with ghosts. Vanguard\'s been up there since before anyone alive today had a smartphone.']],
 obj:[{id:'van',t:'Honor Vanguard 1',ev:'collect:vanguard1',tgt:'vanguard1'},{id:'sky',t:'Honor Skylab',ev:'collect:skylab',tgt:'skylab'},{id:'gen',t:'Recover Genesis capsule (Utah desert)',ev:'collect:genesis',tgt:'genesis'}],
 done:[['HOUSTON','Not everything that fails is wasted. Genesis still taught us what the Sun is made of.']],reward:{score:2000,txt:'Orbital debris catalogued'}},
{id:'m9',n:9,title:'THE EYES THAT NEVER BLINK',tag:'Hubble · Webb · ISS',
 brief:'Hubble launched in 1990 with a flawed mirror and was rescued by astronauts in 1993. James Webb launched on Christmas Day 2021 and now watches the first galaxies from a million miles away. Neither of them was lost. They were saved — which is the other half of the story. Visit them, and dock with the station that keeps people in orbit.',
 intro:[['HOUSTON','Some missions are not rescued by luck. They are rescued by people who refuse to give up.']],
 obj:[{id:'iss',t:'Dock with the ISS (relative speed < 12 m/s)',ev:'dock:iss',tgt:'iss'},{id:'hub',t:'Scan Hubble',ev:'scan:hubble',tgt:'hubble'},{id:'jw',t:'Scan the James Webb Space Telescope',ev:'scan:jwst',tgt:'jwst'}],
 done:[['HOUSTON','Hubble and Webb look backwards in time. And the people who built them looked forward.']],reward:{score:2500,txt:'Observatory data archived'}},
{id:'m10',n:10,title:'THE PILLARS & THE NURSERY',tag:'Orion · Carina · Eagle',
 brief:'Out among the nebulae, new stars are being born from clouds of gas and dust. Hubble photographed the Pillars of Creation in 1995; JWST re-imaged them in 2022. Fly to three stellar nurseries and scan their stars. Nebulae are rich in hydrogen — your ship\'s ramscoop will refuel itself.',
 intro:[['HOUSTON','These aren\'t lost. They\'re beginning. Go and see where the lost things come from.']],
 obj:[{id:'tr',t:'Scan the Trapezium in the Orion Nebula',ev:'scan:trapezium',tgt:'trapezium'},{id:'et',t:'Scan Eta Carinae in the Carina Nebula',ev:'scan:etacar',tgt:'etacar'},{id:'pi',t:'Scan the Pillars of Creation (Eagle Nebula)',ev:'scan:pillars',tgt:'pillars'}],
 done:[['HOUSTON','Pilot — the Archive is filling up. Three files are still open on my desk: Mariner, Huygens, and the little probes of Deep Space 2.']],reward:{score:5000,txt:'Galactic Pilot — Archive almost whole'}},
{id:'m11',n:11,title:'FIRST EYES',tag:'Mariner 4 · Mars 96 · 1965 – 1996',
 brief:'On July 14, 1965, Mariner 4 flew past Mars and sent home 21 photographs: the first close-up pictures of another planet. They showed craters, not canals, and changed what humanity believed about Mars. Mariner 4 fell silent in 1967 and still circles the Sun. Thirty-one years later, Russia\'s ambitious Mars 96 never left Earth\'s grip: its upper stage failed to fire, and it fell back over the Pacific and South America. Honor the first eyes, then the last hope that never got to see.',
 intro:[['HOUSTON','Mariner 4 had less computing power than a pocket calculator. Twenty-one pictures, sent one slow line at a time — and they rewrote a planet.'],['HOUSTON','Find it in orbit around the Sun, between Earth and Mars. Then go and find what is left of Mars 96.']],
 obj:[{id:'m4',t:'Honor Mariner 4 in solar orbit (between Earth and Mars)',ev:'collect:mariner4',tgt:'mariner4'},{id:'m96',t:'Recover Mars 96 debris (Earth, Pacific side of South America)',ev:'collect:mars96',tgt:'mars96'},{id:'sc',t:'Scan Mars (press E near the planet)',ev:'scan:mars',tgt:'mars'}],
 done:[['HOUSTON','Some missions see so much they cannot be forgotten. Others never got to see at all. Both belong in the Archive.']],reward:{score:2500,txt:'Mars atlas added to the Archive'}},
{id:'m12',n:12,title:'HUYGENS',tag:'Titan · January 14, 2005',
 brief:'On January 14, 2005, ESA\'s Huygens probe drifted down through the orange haze of Titan on a parachute and became the first machine ever landed in the outer Solar System. For about 72 minutes it sent home pictures of river channels and a dim, damp plain, until the signal faded. Land softly on Titan, where the air is thick enough to slow you, and sit beside it.',
 intro:[['HOUSTON','Titan\'s atmosphere is thicker than Earth\'s. Use it: let drag do the braking, and keep your descent gentle.'],['PILOT','A river channel, on a moon of Saturn.']],
 obj:[{id:'tt',t:'Land safely on Titan (< 5 m/s)',ev:'land:titan',tgt:'titan'},{id:'hu',t:'Honor the Huygens probe (press E)',ev:'collect:huygens',tgt:'huygens'}],
 done:[['HOUSTON','Seventy-two minutes of data from a world nobody had seen. Huygens did more than anyone dared hope.']],reward:{score:2500,txt:'Titan survey added to the Archive'}},
{id:'m13',n:13,title:'DEEP SPACE 2',tag:'Mars south pole · December 3, 1999',
 brief:'Riding on Mars Polar Lander in 1999 were two tiny probes named Amundsen and Scott, each about the size of a grapefruit, built to slam into the polar ice at 190 metres per second and burrow in. They were called Deep Space 2. Their signals were due hours after landing. Nothing ever came. Find them near the south pole of Mars, and bring their last signals home to the Archive.',
 intro:[['HOUSTON','They were never meant to survive the crash — just to talk afterwards. Nobody ever heard them.'],['PILOT','Then we will listen now.']],
 obj:[{id:'d1',t:'Recover Deep Space 2 “Amundsen”',ev:'collect:ds2a',tgt:'ds2a'},{id:'d2',t:'Recover Deep Space 2 “Scott”',ev:'collect:ds2b',tgt:'ds2b'},{id:'sp',t:'Land safely on Mars (< 5 m/s)',ev:'land:mars',tgt:'mars'}],
 done:[['HOUSTON','Two probes, two names, one last silent leap. You gave them an ending.']],reward:{score:5000,txt:'Galactic Pilot — Deep Space commendation'}},
{id:'m14',n:14,title:'MY BATTERY IS LOW',tag:'Mars · 2004 → 2019',
 brief:'Two rovers, built for ninety days each, landed on Mars in January 2004. Spirit became stuck in sand in 2009 and went quiet in 2010. Opportunity roamed for almost fifteen years until a planet-wide dust storm blotted out the Sun in 2018. The rovers are still out there, resting where they stopped. Go and find them.',
 intro:[['HOUSTON','They outlived their warranty by more than a decade. Be kind to them.'],['PILOT','Always.']],
 obj:[{id:'sp',t:'Recover Spirit in Gusev Crater',ev:'collect:spirit',tgt:'spirit'},{id:'op',t:'Recover Opportunity on Meridiani Planum',ev:'collect:opportunity',tgt:'opportunity'},{id:'ld',t:'Touch down on Mars (< 5 m/s)',ev:'land:mars',tgt:'mars'}],
 done:[['HOUSTON','Rest well, both of you. Thank you for fifteen years of postcards.']],reward:{score:3500,txt:'Rover Keeper commendation'}},
{id:'m15',n:15,title:'FIRST FOOTPRINTS',tag:'Surface firsts · 1966 – 1976',
 brief:'Before humans walked on other worlds, small robots went first. Luna 9 touched the Moon in 1966. Mars 3 spoke for seconds in 1971. Venera 7 whispered up from the furnace of Venus in 1970. Viking 1 sent Mars home in colour in 1976. Find the pioneers of the surface.',
 intro:[['HOUSTON','Every landing you make stands on the shoulders of these.']],
 obj:[{id:'l9',t:'Recover Luna 9 on the Moon',ev:'collect:luna9',tgt:'luna9'},{id:'v7',t:'Recover Venera 7 on Venus',ev:'collect:venera7',tgt:'venera7'},{id:'m3',t:'Recover Mars 3',ev:'collect:mars3',tgt:'mars3'},{id:'vk',t:'Recover Viking 1 at Chryse Planitia',ev:'collect:viking1',tgt:'viking1'}],
 done:[['HOUSTON','Four worlds, four firsts. Quite a family album.']],reward:{score:4000,txt:'Surface Pioneer commendation'}},
{id:'m16',n:16,title:'BOOTS ON THE GROUND',tag:'Moon · on foot',
 brief:'Machines can go first, but the story is better when someone walks it. Land on the Moon, step out of the airlock, collect samples from the regolith and plant a flag. Take your time. Breathe slowly. The suit has air for a while.',
 intro:[['HOUSTON','Land, press N to leave the seat, walk to the airlock at the back and press E. Then step out.']],
 obj:[{id:'ld',t:'Land on the Moon (< 5 m/s)',ev:'land:moon',tgt:'moon'},{id:'ev',t:'Step out of the ship onto the Moon (N, walk to the airlock, E)',ev:'eva:moon'},{id:'sm',t:'Collect 3 samples on foot (E near a glowing rock)',ev:'samples:3'},{id:'fl',t:'Plant a flag (I)',ev:'flag:moon'}],
 done:[['HOUSTON','One small step, pilot. Welcome back inside.']],reward:{score:3000,perk:'suit',txt:'Suit air lasts twice as long'}}
,{id:'m17',n:17,title:'THE OTHER LANDERS',tag:'Mars · twin machines',
 brief:'Mars has more stories than the ones we know best. Viking 2 worked for three years in the cold of Utopia Planitia. Mars 2 never got the chance. Find both, and honour them.',
 intro:[['HOUSTON','Two more names for the archive, pilot. One worked hard, one fell short. Both deserve a visit.']],
 obj:[{id:'v2',t:'Recover Viking 2 at Utopia Planitia',ev:'collect:viking2',tgt:'viking2'},{id:'m2',t:'Recover Mars 2 in the southern highlands',ev:'collect:mars2',tgt:'mars2'}],
 done:[['HOUSTON','Two more voices in the archive. Thank you, pilot.']],reward:{score:2500,perk:'scanner',txt:'Mars Remembered · radar ×2'}}
,{id:'m22',n:22,title:'THE LITTLE ROVER',tag:'Mars · July 4 – September 27, 1997',
 brief:'On Independence Day 1997, a lander wrapped in airbags bounced across Ares Vallis, came to rest, and opened. Out rolled Sojourner, the first wheeled robot on another planet, about the size of a microwave oven. It was meant to last a week. Together with its lander, Mars Pathfinder, it sent home over 16,000 pictures before the signal stopped on September 27, 1997. Go and keep them company.',
 intro:[['HOUSTON','Sojourner drove about a hundred metres in all. It changed how we explore Mars.'],['PILOT','Small steps, then.']],
 obj:[{id:'pf',t:'Recover Mars Pathfinder at Ares Vallis',ev:'collect:pathfinder',tgt:'pathfinder'},{id:'sj',t:'Recover the Sojourner rover beside it',ev:'collect:sojourner',tgt:'sojourner'}],
 done:[['HOUSTON','A week was the plan. Twelve weeks was the reality. Every rover since has followed those wheel tracks.']],reward:{score:3000,txt:'Rover pioneers added to the Archive'}}
,{id:'m23',n:23,title:'HARD LANDINGS',tag:'Moon · 1959 · 2019',
 brief:'Not every first ends well. In 1959 Luna 2 became the first thing humans ever put on another world: it hit the Moon on purpose. Sixty years later, in 2019, two attempts to land softly were lost within months of each other. Israel\'s Beresheet fell in the Sea of Serenity, and India\'s Vikram lost contact two kilometres above the south pole. Visit all three. Each one made the next try safer.',
 intro:[['HOUSTON','Three landers, sixty years apart. One was meant to crash. Two were meant not to.'],['PILOT','Then let us be gentle.']],
 obj:[{id:'l2',t:'Recover Luna 2 near Palus Putredinis',ev:'collect:luna2',tgt:'luna2'},{id:'be',t:'Recover Beresheet in the Sea of Serenity',ev:'collect:beresheet',tgt:'beresheet'},{id:'vi',t:'Recover Vikram near the lunar south pole',ev:'collect:vikram2',tgt:'vikram2'}],
 done:[['HOUSTON','A first, and two close calls. The Moon keeps teaching.']],reward:{score:3500,txt:'Lunar Keeper commendation'}}
];
const MBY={};MISSIONS.forEach(m=>MBY[m.id]=m);
const PERK_TXT={cells:'FUEL USE −15%',armor:'IMPACT DAMAGE −20%',thrust:'ACCELERATION +15%',scanner:'RADAR ×2',hyper:'HYPERDRIVE COOLDOWN −35%',suit:'SUIT AIR ×2'};
function evt(name){
 for(const m of MISSIONS){if(S.mdone[m.id])continue;const st=S.mobj[m.id]||(S.mobj[m.id]={});
  for(const o of m.obj){if(st[o.id])continue;if(o.ev===name){st[o.id]=true;objDone(m,o)}if(m.seq)break}
  if(m.obj.every(o=>st[o.id])&&!S.mdone[m.id])missionDone(m)}
 refreshMissions();
}
function objDone(m,o){saveGame();S.score+=100;AUD.chime();toast('OBJECTIVE COMPLETE — '+o.t.split('(')[0].trim(),'good');autoTarget()}
function missionDone(m){
 S.mdone[m.id]=true;S.mstars[m.id]=starsFor(m);S.score+=m.reward.score;if(m.reward.perk)S.perks[m.reward.perk]=true;
 $('mcT').textContent=m.title;V12.starNote(m);$('mcR').textContent='★'.repeat(S.mstars[m.id])+'☆'.repeat(3-S.mstars[m.id])+'  +'+fmt(m.reward.score)+' PTS · '+m.reward.txt.toUpperCase();
 const e=$('mcomp');e.classList.remove('gone','out');const c=e.cloneNode(true);e.replaceWith(c);AUD.fanfare();
 setTimeout(()=>c.classList.add('out'),4600);setTimeout(()=>c.classList.add('gone'),5400);
 setTimeout(()=>subs(m.done),2200);F7.lbPush();setTimeout(()=>F7.quiz(m.id),9500);saveGame();
 const left=MISSIONS.filter(x=>!S.mdone[x.id]);
 if(!left.length)setTimeout(epilogue,9000);else if(S.track===m.id){S.track=left[0].id;autoTarget()}
}
function autoTarget(){const m=MBY[S.track];if(!m)return;const st=S.mobj[m.id]||{};const o=m.obj.find(x=>!st[x.id]);if(o&&o.tgt)S.target=o.tgt}
function currentObj(){const m=MBY[S.track];if(!m||S.mdone[m.id])return null;const st=S.mobj[m.id]||{};return m.obj.find(x=>!st[x.id])||null}
const NEAR=[];MISSIONS.forEach(m=>m.obj.forEach(o=>{if(o.ev.startsWith('near:')){const[,id,d]=o.ev.split(':');NEAR.push({ev:o.ev,id,d:+d})}}));
let nearT=0;
function missionTick(dt){
 nearT-=dt;if(nearT>0)return;nearT=.3;
 for(const n of NEAR){const e=byId[n.id];if(e&&e.loc===S.loc&&S.pos.distanceTo(e.pos)-(e.R||0)<n.d)evt(n.ev)}
 if(!S.flags.launched&&!S.landed&&S.loc==='sol'&&S.pos.distanceTo(earth.pos)-earth.R>500){S.flags.launched=true;evt('launch');subs([['HOUSTON','Tower clear. Great climb, pilot. Mars is a long way — try the throttle slider, or warp with J.']])}
 if(S.landed&&S.landed===earth&&S.collected.beagle2&&!S.mdone.m1)evt('home');
}
function refreshMissions(){buildMissionList();$('misCount').textContent=Object.keys(S.mdone).length+'/'+MISSIONS.length;buildInventory()}
let subQ=[],subT=0;
function subs(lines){subQ.push(...lines);if(subT<=0)nextSub()}
function nextSub(){const l=subQ.shift();if(!l){$('subs').innerHTML='';subT=0;return}$('subs').innerHTML=`<div class="ln"><span class="who">${l[0]==='HOUSTON'?'HOUSTON · DANA':l[0]}</span>${l[1]}</div>`;subT=Math.max(3.6,l[1].length*.055);AUD.click()}
function openBrief(m){
 S.briefM=m;$('bkKick').textContent='MISSION '+pad2(m.n)+' · BRIEFING';$('bkTitle').textContent=m.title;$('bkTag').textContent=m.tag;$('bkObjs').innerHTML=m.obj.map(o=>`<div>${o.t}</div>`).join('');
 const el=$('bkTxt');el.textContent='';let i=0;clearInterval(openBrief.iv);openBrief.iv=setInterval(()=>{i+=2;el.textContent=m.brief.slice(0,i);if(i>=m.brief.length)clearInterval(openBrief.iv)},16);
 S.prevUi=S.ui;setUI('brief');AUD.open();S.mseen[m.id]=true;VO.say(m.brief,'NARRATOR')}
function epilogue(){
 $('epiNames').textContent=LOSTIDS.map(i=>(byId[i]?byId[i].name:i).toUpperCase()).join('  ·  ');
 startCredits();$('epiStats').textContent='FINAL SCORE '+fmt(S.score)+' · TIME '+Math.floor(S.playTime/60)+'m '+Math.floor(S.playTime%60)+'s';setUI('epi');AUD.fanfare()}

