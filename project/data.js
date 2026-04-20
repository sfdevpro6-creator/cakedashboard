// Real AE names pulled from the source leaderboard screenshot.
// Numbers are realistic mock values in the same shape as the Excel report.
// In production these would be queried from Salesforce (Loan__c + Owner.Name).

window.AE_DATA = [
  { name: "Andre Yerkanyan",         region: "West",     today: { subs: 6, vol: 3240450 }, wtd: { subs: 31, vol: 20829410, days: [3,6,5,7,4,6] }, mtd: { subs: 60, locked: 38, vol: 47688892 }, funded: { count: 50, vol: 45389250 }, goal: 40000000, streak: 12 },
  { name: "Michael Akopyan",         region: "West",     today: { subs: 8, vol: 3605250 }, wtd: { subs: 31, vol: 26606142, days: [6,4,5,4,7,5] }, mtd: { subs: 65, locked: 30, vol: 47668092 }, funded: { count: 40, vol: 38060172 }, goal: 40000000, streak: 9 },
  { name: "Aryan Sadighi",           region: "West",     today: { subs: 7, vol: 2684300 }, wtd: { subs: 31, vol: 16677681, days: [1,5,8,9,5,3] }, mtd: { subs: 72, locked: 31, vol: 31633576 }, funded: { count: 28, vol: 24693568 }, goal: 35000000, streak: 6 },
  { name: "Arshage Aroush",          region: "Central",  today: { subs: 5, vol: 4634500 }, wtd: { subs: 25, vol: 18196070, days: [5,6,4,3,7,0] }, mtd: { subs: 60, locked: 24, vol: 35766460 }, funded: { count: 21, vol: 21923235 }, goal: 30000000, streak: 11 },
  { name: "Alvin Melkomian",         region: "East",     today: { subs: 4, vol: 2274400 }, wtd: { subs: 21, vol: 15513750, days: [2,3,4,5,5,2] }, mtd: { subs: 45, locked: 22, vol: 34519675 }, funded: { count: 25, vol: 17085030 }, goal: 25000000, streak: 5 },
  { name: "Allen Brunner",           region: "West",     today: { subs: 3, vol: 1613500 }, wtd: { subs: 20, vol: 14556359, days: [2,4,3,4,4,3] }, mtd: { subs: 45, locked: 22, vol: 28440680 }, funded: { count: 25, vol: 16215012 }, goal: 25000000, streak: 7 },
  { name: "Henry Manukyan",          region: "East",     today: { subs: 3, vol: 991500  }, wtd: { subs: 17, vol: 7432465,  days: [2,2,3,4,3,3] }, mtd: { subs: 52, locked: 22, vol: 21603615 }, funded: { count: 14, vol: 14233492 }, goal: 20000000, streak: 4 },
  { name: "Christopher Alexsandros", region: "Central",  today: { subs: 3, vol: 1037500 }, wtd: { subs: 17, vol: 6140750,  days: [1,2,3,4,5,2] }, mtd: { subs: 23, locked: 16, vol: 11134622 }, funded: { count: 19, vol: 11134622 }, goal: 15000000, streak: 3 },
  { name: "Darius Jackson",          region: "South",    today: { subs: 3, vol: 687100  }, wtd: { subs: 15, vol: 6436765,  days: [2,1,3,4,3,2] }, mtd: { subs: 33, locked: 12, vol: 23007654 }, funded: { count: 12, vol: 8278376  }, goal: 20000000, streak: 2 },
  { name: "Steven Azizian",          region: "West",     today: { subs: 3, vol: 1102250 }, wtd: { subs: 14, vol: 8731500,  days: [1,2,3,3,3,2] }, mtd: { subs: 34, locked: 18, vol: 22333543 }, funded: { count: 10, vol: 7686900  }, goal: 18000000, streak: 5 },
  { name: "Contessa Noel",           region: "Central",  today: { subs: 3, vol: 1995250 }, wtd: { subs: 14, vol: 8844667,  days: [2,3,2,3,2,2] }, mtd: { subs: 19, locked: 10, vol: 8292304  }, funded: { count: 8,  vol: 7358025  }, goal: 15000000, streak: 3 },
  { name: "Art Terzyan",             region: "East",     today: { subs: 1, vol: 237750  }, wtd: { subs: 13, vol: 3244250,  days: [2,2,2,3,2,2] }, mtd: { subs: 32, locked: 13, vol: 19258028 }, funded: { count: 13, vol: 8765200  }, goal: 18000000, streak: 4 },
  { name: "Noah Islas",              region: "South",    today: { subs: 2, vol: 453000  }, wtd: { subs: 12, vol: 5717050,  days: [3,2,2,3,1,1] }, mtd: { subs: 26, locked: 14, vol: 16971843 }, funded: { count: 6,  vol: 5961500  }, goal: 15000000, streak: 2 },
  { name: "Ashot Gafafyan",          region: "West",     today: { subs: 2, vol: 2076250 }, wtd: { subs: 12, vol: 6775150,  days: [2,1,3,2,2,2] }, mtd: { subs: 30, locked: 10, vol: 13892725 }, funded: { count: 11, vol: 5052800  }, goal: 15000000, streak: 6 },
  { name: "Austin Schreibman",       region: "East",     today: { subs: 2, vol: 1375300 }, wtd: { subs: 11, vol: 3729000,  days: [1,1,2,3,2,2] }, mtd: { subs: 23, locked: 9,  vol: 10947150 }, funded: { count: 9,  vol: 4862355  }, goal: 12000000, streak: 1 },
  { name: "Michael Muradyan",        region: "Central",  today: { subs: 2, vol: 960000  }, wtd: { subs: 11, vol: 2692375,  days: [1,1,2,2,3,2] }, mtd: { subs: 26, locked: 12, vol: 6645458  }, funded: { count: 8,  vol: 4649750  }, goal: 12000000, streak: 2 },
  { name: "Haroutun Arzrounian",     region: "West",     today: { subs: 2, vol: 808000  }, wtd: { subs: 10, vol: 2202250,  days: [1,1,2,2,2,2] }, mtd: { subs: 14, locked: 7,  vol: 6147631  }, funded: { count: 7,  vol: 3319250  }, goal: 10000000, streak: 2 },
  { name: "Artin Nazarian",          region: "South",    today: { subs: 2, vol: 1330000 }, wtd: { subs: 8,  vol: 3296693,  days: [1,1,1,2,2,1] }, mtd: { subs: 10, locked: 5,  vol: 6193100  }, funded: { count: 5,  vol: 2826376  }, goal: 10000000, streak: 1 },
  { name: "Chris Minassian",         region: "East",     today: { subs: 1, vol: 335000  }, wtd: { subs: 8,  vol: 3481800,  days: [1,1,1,2,2,1] }, mtd: { subs: 34, locked: 13, vol: 18971843 }, funded: { count: 23, vol: 14233492 }, goal: 18000000, streak: 4 },
  { name: "Mel Menendez",            region: "Central",  today: { subs: 1, vol: 360000  }, wtd: { subs: 7,  vol: 3000000,  days: [1,1,1,1,2,1] }, mtd: { subs: 19, locked: 9,  vol: 8292304  }, funded: { count: 6,  vol: 2942350  }, goal: 10000000, streak: 1 },
  { name: "David Gafafyan",          region: "West",     today: { subs: 1, vol: 100000  }, wtd: { subs: 6,  vol: 2117350,  days: [1,0,1,1,2,1] }, mtd: { subs: 18, locked: 7,  vol: 9019625  }, funded: { count: 6,  vol: 2555356  }, goal: 10000000, streak: 0 },
  { name: "Areg Nazarian",           region: "South",    today: { subs: 1, vol: 368000  }, wtd: { subs: 5,  vol: 2222525,  days: [0,1,1,1,1,1] }, mtd: { subs: 13, locked: 6,  vol: 8907250  }, funded: { count: 5,  vol: 2031073  }, goal: 10000000, streak: 0 },
  { name: "Blake Howell",            region: "East",     today: { subs: 1, vol: 1365000 }, wtd: { subs: 4,  vol: 2475750,  days: [0,1,1,1,1,0] }, mtd: { subs: 21, locked: 8,  vol: 6096559  }, funded: { count: 4,  vol: 1526670  }, goal: 10000000, streak: 0 },
  { name: "Zildjian Cecilio",        region: "West",     today: { subs: 0, vol: 0       }, wtd: { subs: 4,  vol: 1808400,  days: [0,1,1,0,1,1] }, mtd: { subs: 15, locked: 6,  vol: 5948600  }, funded: { count: 3,  vol: 1465010  }, goal: 8000000,  streak: 0 },
  { name: "Kyle Pontello",           region: "Central",  today: { subs: 0, vol: 0       }, wtd: { subs: 4,  vol: 2295955,  days: [0,1,1,1,1,0] }, mtd: { subs: 17, locked: 7,  vol: 7205175  }, funded: { count: 4,  vol: 1396300  }, goal: 8000000,  streak: 0 },
  { name: "Grigor Ajaryan",          region: "East",     today: { subs: 0, vol: 0       }, wtd: { subs: 3,  vol: 2275200,  days: [0,1,1,0,1,0] }, mtd: { subs: 18, locked: 7,  vol: 4310243  }, funded: { count: 3,  vol: 1270110  }, goal: 8000000,  streak: 0 },
  { name: "Hayk Zardaryan",          region: "South",    today: { subs: 0, vol: 0       }, wtd: { subs: 3,  vol: 2229500,  days: [0,1,1,0,1,0] }, mtd: { subs: 16, locked: 7,  vol: 8720700  }, funded: { count: 2,  vol: 968750   }, goal: 8000000,  streak: 0 },
  { name: "Jordan Lee",              region: "West",     today: { subs: 0, vol: 0       }, wtd: { subs: 1,  vol: 460250,   days: [0,1,0,0,0,0] }, mtd: { subs: 9,  locked: 3,  vol: 4310243  }, funded: { count: 1,  vol: 468750   }, goal: 8000000,  streak: 0 },
];

// Team-level aggregates (match Excel grand totals roughly)
window.TEAM_GOALS = {
  mtdSubsGoal: 900,
  mtdVolGoal: 500_000_000,
  mtdFundedGoal: 250_000_000,
};
