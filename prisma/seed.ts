import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { recomputeMatchStats } from "../lib/stats/career";
import { recomputeRankings } from "../lib/ranking/engine";
import { generateMonthlyAwards } from "../lib/awards/monthly";
import { monthKey, prevMonthKey } from "../lib/utils";

const prisma = new PrismaClient();
const PASSWORD = "Demo@1234";

const FIRST = ["Aarav", "Vivaan", "Aditya", "Arjun", "Reyansh", "Krishna", "Ishaan", "Rohan", "Kabir", "Dhruv", "Yuvraj", "Veer", "Aryan", "Kunal", "Manav", "Rishi", "Sai", "Dev", "Om", "Neil", "Karan", "Laksh", "Parth", "Tejas"];
const LAST = ["Sharma", "Verma", "Patel", "Yadav", "Singh", "Gupta", "Reddy", "Nair", "Kumar", "Joshi", "Mehta", "Rao"];

const rand = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const ri = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

async function truncateAll() {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE '_prisma%'`;
  if (tables.length) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
  }
}

/** Simulate one innings of ~overs, creating BallEvents. Returns the innings id. */
async function simulateInnings(matchId: string, inningsNo: number, battingSide: "HOME" | "AWAY", batsmen: string[], bowlers: string[], overs: number, target?: number) {
  const innings = await prisma.innings.create({
    data: { matchId, inningsNo, battingSide, target: target ?? null, status: "COMPLETED" },
  });

  let strikerIdx = 0, nonStrikerIdx = 1, nextBatsman = 2;
  let totalRuns = 0, wickets = 0, legalBalls = 0, extras = 0, seq = 0;
  const balls: any[] = [];

  for (let over = 0; over < overs && wickets < batsmen.length - 1; over++) {
    const bowler = bowlers[over % bowlers.length];
    let ballInOver = 0;
    while (ballInOver < 6 && wickets < batsmen.length - 1) {
      const striker = batsmen[strikerIdx];
      const roll = Math.random();
      let runs = 0, isFour = false, isSix = false, isWicket = false, extraType: string | null = null, extraRuns = 0;

      if (roll < 0.08) { extraType = Math.random() < 0.6 ? "WIDE" : "NOBALL"; extraRuns = 1; }
      else if (roll < 0.16) { isWicket = true; }
      else if (roll < 0.30) { runs = 4; isFour = true; }
      else if (roll < 0.37) { runs = 6; isSix = true; }
      else if (roll < 0.60) { runs = 1; }
      else if (roll < 0.72) { runs = 2; }
      else { runs = 0; }

      const legal = extraType !== "WIDE" && extraType !== "NOBALL";
      seq += 1;
      balls.push({
        matchId, inningsId: innings.id, sequence: seq, overNo: over, ballNo: ballInOver + 1, isLegal: legal,
        strikerId: striker, bowlerId: bowler,
        runs, extraType, extraRuns, isFour, isSix,
        isWicket, dismissalType: isWicket ? rand(["BOWLED", "CAUGHT", "LBW", "RUN_OUT"]) : null,
        outPlayerId: isWicket ? striker : null,
        fielderId: isWicket ? rand(bowlers) : null,
      });

      totalRuns += runs + extraRuns;
      extras += extraRuns;
      if (legal) { legalBalls += 1; ballInOver += 1; }
      if (isWicket) {
        wickets += 1;
        if (nextBatsman < batsmen.length) { strikerIdx = nextBatsman; nextBatsman += 1; }
      } else if (runs % 2 === 1) {
        [strikerIdx, nonStrikerIdx] = [nonStrikerIdx, strikerIdx];
      }
      if (target && totalRuns >= target) break;
    }
    [strikerIdx, nonStrikerIdx] = [nonStrikerIdx, strikerIdx]; // over change
    if (target && totalRuns >= target) break;
  }

  await prisma.ballEvent.createMany({ data: balls.map((b) => ({ ...b, dismissalType: b.dismissalType as any, extraType: b.extraType as any })) });
  await prisma.innings.update({ where: { id: innings.id }, data: { totalRuns, wickets, legalBalls, extras } });
  return { id: innings.id, totalRuns, wickets };
}

async function main() {
  console.log("⏳ Truncating…");
  await truncateAll();
  const hash = await bcrypt.hash(PASSWORD, 10);

  const academy = await prisma.academy.create({
    data: {
      name: "Nextgen Cricket Academy", slug: "nextgen-cricket-academy",
      tagline: "Building champions, one over at a time",
      city: "Gurugram", state: "Haryana", phone: "+91 98100 00000",
      email: "info@nextgencricket.test", address: "Sector 56, Gurugram, Haryana 122011",
    },
  });
  const academyId = academy.id;
  await prisma.rankingFormula.create({ data: { academyId, name: "Default", isActive: true } });
  await prisma.setting.create({ data: { academyId, key: "feeReminderDays", value: "7" } });

  await prisma.user.create({ data: { academyId, email: "superadmin@academy.test", name: "Academy Admin", role: "SUPER_ADMIN", passwordHash: hash } });

  // Coaches
  const coachDefs = [
    { name: "Rahul Dravid", spec: "Batting", qual: "Level 3 BCCI", exp: 15 },
    { name: "Zaheer Khan", spec: "Fast Bowling", qual: "Level 2 BCCI", exp: 10 },
    { name: "Anil Kumble", spec: "Spin Bowling", qual: "Level 3 BCCI", exp: 12 },
  ];
  const coaches = [];
  for (let i = 0; i < coachDefs.length; i++) {
    const c = coachDefs[i];
    const user = await prisma.user.create({ data: { academyId, email: i === 0 ? "coach@academy.test" : `coach${i}@academy.test`, name: c.name, role: "COACH", passwordHash: hash } });
    coaches.push(await prisma.coach.create({ data: { academyId, userId: user.id, specialization: c.spec, qualification: c.qual, experienceYears: c.exp, certifications: c.qual, bio: `${c.spec} specialist with ${c.exp} years of experience.` } }));
  }

  // Players (24)
  const cats = ["U12", "U14", "U16", "U16", "U19", "SENIOR"];
  const roles = ["BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const;
  const players = [];
  for (let i = 0; i < 24; i++) {
    const firstName = FIRST[i % FIRST.length];
    const lastName = rand(LAST);
    const category = cats[i % cats.length];
    const role = roles[i % roles.length];
    const ageBase = ({ U12: 11, U14: 13, U16: 15, U19: 18, SENIOR: 22 } as any)[category];
    const player = await prisma.player.create({
      data: {
        academyId, registrationNo: `NCA${1001 + i}`, firstName, lastName,
        dob: new Date(2026 - ageBase, ri(0, 11), ri(1, 28)), gender: "MALE",
        playingRole: role, battingStyle: i % 4 === 0 ? "LEFT_HAND" : "RIGHT_HAND",
        bowlingStyle: role === "BOWLER" || role === "ALL_ROUNDER" ? rand(["FAST", "MEDIUM", "OFF_SPIN", "LEG_SPIN"]) : "NONE",
        category, batch: rand(["Morning", "Evening"]), jerseyNo: i + 1,
        status: i < 22 ? "ACTIVE" : "TRIAL",
        heightCm: ri(140, 185), weightKg: ri(35, 78), fitnessScore: ri(60, 95),
        city: "Gurugram", state: "Haryana", bloodGroup: rand(["O+", "A+", "B+", "AB+"]),
        fatherName: `Mr. ${rand(LAST)}`, motherName: `Mrs. ${rand(LAST)}`, parentPhone: `+9198${ri(10000000, 99999999)}`,
      },
    });
    players.push(player);
    await prisma.playerCareerStats.create({ data: { playerId: player.id } });
  }

  // Player login → first player
  const playerUser = await prisma.user.create({ data: { academyId, email: "player@academy.test", name: `${players[0].firstName} ${players[0].lastName}`, role: "PLAYER", passwordHash: hash } });
  await prisma.player.update({ where: { id: players[0].id }, data: { userId: playerUser.id } });

  // Parent → children players[0], players[1]
  const parentUser = await prisma.user.create({ data: { academyId, email: "parent@academy.test", name: "Suresh Sharma", role: "PARENT", passwordHash: hash } });
  const parent = await prisma.parent.create({ data: { academyId, userId: parentUser.id, occupation: "Business", phone: "+91 98765 43210" } });
  await prisma.parentChild.createMany({ data: [
    { parentId: parent.id, playerId: players[0].id, relation: "FATHER", isPrimary: true },
    { parentId: parent.id, playerId: players[1].id, relation: "FATHER", isPrimary: true },
  ] });

  // Employee
  const empUser = await prisma.user.create({ data: { academyId, email: "employee@academy.test", name: "Priya Mehta", role: "EMPLOYEE", passwordHash: hash } });
  const employee = await prisma.employee.create({ data: { academyId, userId: empUser.id, designation: "Front Desk Manager", department: "Office", salaryMinor: 2500000 } });
  await prisma.task.createMany({ data: [
    { academyId, employeeId: employee.id, title: "Follow up on pending fee invoices", status: "TODO", priority: "HIGH" },
    { academyId, employeeId: employee.id, title: "Prepare summer camp registration desk", status: "IN_PROGRESS" },
    { academyId, employeeId: employee.id, title: "Update notice board", status: "DONE" },
  ] });
  await prisma.leave.create({ data: { academyId, employeeId: employee.id, fromDate: new Date(Date.now() + 7 * 864e5), toDate: new Date(Date.now() + 9 * 864e5), reason: "Family function", status: "PENDING" } });

  // Teams (two U16 sides for academy-vs-academy matches with full stats)
  const teamA = await prisma.team.create({ data: { academyId, name: "Nextgen U16 Warriors", slug: "u16-warriors", ageGroup: "U16", coachId: coaches[0].id, stats: { create: {} } } });
  const teamB = await prisma.team.create({ data: { academyId, name: "Nextgen U16 Strikers", slug: "u16-strikers", ageGroup: "U16", coachId: coaches[1].id, stats: { create: {} } } });
  const teamSr = await prisma.team.create({ data: { academyId, name: "Nextgen Senior Royals", slug: "senior-royals", ageGroup: "SENIOR", coachId: coaches[2].id, stats: { create: {} } } });

  const u16 = players.filter((p) => p.category === "U16");
  const squadA = u16.slice(0, Math.ceil(u16.length / 2));
  const squadB = u16.slice(Math.ceil(u16.length / 2));
  for (let i = 0; i < squadA.length; i++) await prisma.teamMember.create({ data: { teamId: teamA.id, playerId: squadA[i].id, roleInTeam: i === 0 ? "CAPTAIN" : "PLAYER", jerseyNo: squadA[i].jerseyNo } });
  for (let i = 0; i < squadB.length; i++) await prisma.teamMember.create({ data: { teamId: teamB.id, playerId: squadB[i].id, roleInTeam: i === 0 ? "CAPTAIN" : "PLAYER", jerseyNo: squadB[i].jerseyNo } });
  for (const p of players.filter((p) => p.category === "SENIOR").slice(0, 8)) await prisma.teamMember.create({ data: { teamId: teamSr.id, playerId: p.id } });

  // Packages + enrollments + invoices + payments
  const pkgMonthly = await prisma.package.create({ data: { academyId, name: "Monthly Plan", description: "Standard monthly coaching", priceMinor: 300000, billingCycle: "MONTHLY", durationDays: 30 } });
  const pkgQuarterly = await prisma.package.create({ data: { academyId, name: "Quarterly Plan", description: "3 months, 10% off", priceMinor: 810000, billingCycle: "QUARTERLY", durationDays: 90 } });
  await prisma.package.create({ data: { academyId, name: "Annual Plan", description: "Best value, 2 months free", priceMinor: 3000000, billingCycle: "ANNUAL", durationDays: 365 } });

  const activePlayers = players.filter((p) => p.status === "ACTIVE");
  let invNo = 1001;
  for (let i = 0; i < activePlayers.length; i++) {
    const p = activePlayers[i];
    const pkg = i % 3 === 0 ? pkgQuarterly : pkgMonthly;
    await prisma.playerPackage.create({ data: { academyId, playerId: p.id, packageId: pkg.id } });
    const statusRoll = i % 4;
    const status = statusRoll === 0 ? "PAID" : statusRoll === 1 ? "OVERDUE" : "PENDING";
    const dueOffset = status === "OVERDUE" ? -10 : 7;
    const inv = await prisma.feeInvoice.create({
      data: {
        academyId, invoiceNo: `INV-${invNo++}`, playerId: p.id, packageId: pkg.id, periodKey: monthKey(),
        dueDate: new Date(Date.now() + dueOffset * 864e5),
        subtotalMinor: pkg.priceMinor, totalMinor: pkg.priceMinor,
        paidMinor: status === "PAID" ? pkg.priceMinor : 0, status,
        lines: { create: [{ description: `${pkg.name} — ${monthKey()}`, qty: 1, unitPriceMinor: pkg.priceMinor, lineTotalMinor: pkg.priceMinor }] },
      },
    });
    if (status === "PAID") {
      await prisma.payment.create({ data: { academyId, invoiceId: inv.id, playerId: p.id, kind: "FEE", amountMinor: pkg.priceMinor, method: rand(["UPI", "CASH", "MOCK"]), status: "PAID", payerName: `${p.firstName} ${p.lastName}`, description: `${pkg.name} fees` } });
    }
  }

  // Attendance (last 12 weekdays) for U16 squads
  const attendees = [...squadA, ...squadB];
  for (let d = 1; d <= 12; d++) {
    const date = new Date(); date.setDate(date.getDate() - d);
    const session = await prisma.attendanceSession.create({ data: { academyId, date, type: "PLAYER", teamId: teamA.id, takenById: coaches[0].id, note: "Morning practice" } });
    await prisma.attendanceRecord.createMany({ data: attendees.map((p) => ({ sessionId: session.id, attendeeType: "PLAYER" as const, playerId: p.id, status: (Math.random() < 0.85 ? "PRESENT" : Math.random() < 0.5 ? "ABSENT" : "LATE") as any })) });
  }

  // Matches: 2 completed (simulated), 1 live, 1 scheduled
  async function squadIds(teamId: string) {
    const m = await prisma.teamMember.findMany({ where: { teamId }, select: { playerId: true } });
    return m.map((x) => x.playerId);
  }
  const aIds = await squadIds(teamA.id);
  const bIds = await squadIds(teamB.id);

  for (let n = 0; n < 2; n++) {
    const endedAt = new Date(); endedAt.setDate(endedAt.getDate() - (n === 0 ? 5 : 20));
    const match = await prisma.match.create({
      data: { academyId, title: `U16 Warriors vs Strikers — Match ${n + 1}`, matchType: "PRACTICE", status: "COMPLETED", venue: "Main Ground", oversPerSide: 6, scheduledAt: endedAt, startedAt: endedAt, endedAt, homeTeamId: teamA.id, awayTeamId: teamB.id },
    });
    for (let i = 0; i < aIds.length; i++) await prisma.matchPlayer.create({ data: { matchId: match.id, playerId: aIds[i], side: "HOME", battingOrder: i + 1 } });
    for (let i = 0; i < bIds.length; i++) await prisma.matchPlayer.create({ data: { matchId: match.id, playerId: bIds[i], side: "AWAY", battingOrder: i + 1 } });
    const inn1 = await simulateInnings(match.id, 1, "HOME", aIds, bIds, 6);
    const inn2 = await simulateInnings(match.id, 2, "AWAY", bIds, aIds, 6, inn1.totalRuns + 1);
    const homeWon = inn1.totalRuns >= inn2.totalRuns;
    const mom = rand(homeWon ? aIds : bIds);
    await prisma.match.update({ where: { id: match.id }, data: { winnerTeam: homeWon ? "HOME" : "AWAY", resultText: homeWon ? `${teamA.name} won by ${inn1.totalRuns - inn2.totalRuns} runs` : `${teamB.name} won by ${bIds.length - 1 - inn2.wickets} wickets`, manOfMatchId: mom } });
    await recomputeMatchStats(match.id);
    await prisma.playerCareerStats.updateMany({ where: { playerId: mom }, data: { manOfMatch: { increment: 1 } } });
  }

  // Live match (innings 1 in progress)
  const live = await prisma.match.create({ data: { academyId, title: "U16 Warriors vs Strikers — Live", matchType: "PRACTICE", status: "LIVE", venue: "Main Ground", oversPerSide: 10, scheduledAt: new Date(), startedAt: new Date(), homeTeamId: teamA.id, awayTeamId: teamB.id } });
  for (let i = 0; i < aIds.length; i++) await prisma.matchPlayer.create({ data: { matchId: live.id, playerId: aIds[i], side: "HOME", battingOrder: i + 1 } });
  for (let i = 0; i < bIds.length; i++) await prisma.matchPlayer.create({ data: { matchId: live.id, playerId: bIds[i], side: "AWAY", battingOrder: i + 1 } });
  const liveInn = await prisma.innings.create({ data: { matchId: live.id, inningsNo: 1, battingSide: "HOME", strikerId: aIds[0], nonStrikerId: aIds[1], bowlerId: bIds[0] } });
  await prisma.match.update({ where: { id: live.id }, data: { currentInningsId: liveInn.id } });

  // Scheduled match
  await prisma.match.create({ data: { academyId, title: "U16 Warriors vs City CC", matchType: "LEAGUE", status: "SCHEDULED", venue: "City Stadium", oversPerSide: 20, scheduledAt: new Date(Date.now() + 5 * 864e5), homeTeamId: teamA.id, opponentName: "City Cricket Club" } });

  // Rankings + awards for this month and last (for most-improved)
  await recomputeRankings(academyId, prevMonthKey(new Date()));
  await generateMonthlyAwards(academyId, prevMonthKey(new Date()));
  await recomputeRankings(academyId, monthKey());
  await generateMonthlyAwards(academyId, monthKey());

  // --- Academy contact fields + OTP dummy code ---
  await prisma.academy.update({ where: { id: academyId }, data: {
    whatsappPhone: "+919810000000",
    mapEmbedUrl: "https://www.google.com/maps?q=Gurugram%2C+Haryana&output=embed",
    youtubeUrl: "https://www.youtube.com/@cricket",
    ogImageUrl: "https://placehold.co/1200x630/0f766e/ffffff?text=Nextgen+Cricket+Academy",
  } });
  await prisma.setting.create({ data: { academyId, key: "otp.dummyCode", value: "123456" } });

  // --- Featured players (first 5 active) ---
  for (const p of players.filter((p) => p.status === "ACTIVE").slice(0, 5)) {
    await prisma.player.update({ where: { id: p.id }, data: { isFeatured: true } });
  }

  // --- Coach feedback (evaluations) ---
  const evalNotes = [
    "Excellent head position and balance at the crease. Work on rotating strike against spin.",
    "Strong yorker in the death overs. Focus on a consistent run-up rhythm.",
    "Great agility in the field. Keep building core strength for endurance.",
    "Improved shot selection this month. Add the cover drive to your repertoire.",
  ];
  for (let i = 0; i < 4; i++) {
    const p = players[[0, 1, 2, 5][i]];
    await prisma.evaluation.create({ data: { academyId, playerId: p.id, coachId: coaches[i % coaches.length].id, kind: rand(["TECHNICAL", "FITNESS", "FEEDBACK"]), battingRating: ri(5, 9), bowlingRating: ri(4, 8), fieldingRating: ri(5, 9), fitnessRating: ri(6, 9), notes: evalNotes[i], visibleToParent: true } });
  }

  // --- Banners (hero slider) ---
  await prisma.banner.createMany({ data: [
    { academyId, placement: "HOME_HERO", title: "Where future cricket stars are made.", subtitle: "Premier Cricket Academy", imageUrl: "https://placehold.co/1600x600/0f766e/ffffff?text=Nextgen+Cricket", sortOrder: 0, active: true },
    { academyId, placement: "HOME_HERO", title: "Summer Camp 2026 — Registrations Open", subtitle: "Limited Seats Available", imageUrl: "https://placehold.co/1600x600/115e59/ffffff?text=Summer+Camp+2026", sortOrder: 1, active: true, linkUrl: "/events/summer-camp-2026" },
    { academyId, placement: "HOME_HERO", title: "Train with certified BCCI coaches", subtitle: "All Age Groups U10–Senior", imageUrl: "https://placehold.co/1600x600/134e4a/ffffff?text=Expert+Coaching", sortOrder: 2, active: true, linkUrl: "/coaches" },
  ] });

  // --- News + Blog (unified) ---
  await prisma.newsPost.createMany({ data: [
    { academyId, slug: "u16-wins-district-cup", title: "U16 Warriors win the District Cup!", excerpt: "A thrilling final saw our U16 team lift the trophy.", body: "Our U16 Warriors put on a dominant performance to win the district championship in a nail-biting final.", status: "PUBLISHED", publishedAt: new Date(), category: "Player Achievements", type: "NEWS" },
    { academyId, slug: "summer-camp-2026-open", title: "Summer Camp 2026 registrations open", excerpt: "Join our flagship summer coaching camp.", body: "Registrations are now open for the 2026 summer camp across all age groups. Limited seats available.", status: "PUBLISHED", publishedAt: new Date(Date.now() - 864e5), category: "Academy News", type: "NEWS" },
    { academyId, slug: "new-bowling-machines", title: "New bowling machines installed", excerpt: "State-of-the-art training equipment added.", body: "We have upgraded our nets with two new programmable bowling machines for advanced practice.", status: "PUBLISHED", publishedAt: new Date(Date.now() - 2 * 864e5), category: "Academy News", type: "NEWS" },
    { academyId, slug: "5-batting-drills-for-timing", title: "5 batting drills to improve your timing", excerpt: "Simple drills any young batter can practise at home.", body: "1. Shadow batting in front of a mirror.\n2. Drop-and-hit with a partner.\n3. Tennis-ball throwdowns.\n4. One-bounce wall rebounds.\n5. Slow-motion drives focusing on the swing path.", status: "PUBLISHED", publishedAt: new Date(Date.now() - 3 * 864e5), category: "Batting Tips", type: "BLOG", seoDescription: "Five easy batting drills to sharpen your timing and shot-making.", keywords: "batting tips, cricket drills, timing" },
    { academyId, slug: "fast-bowling-basics", title: "Fast bowling basics: building a smooth run-up", excerpt: "Rhythm beats raw speed — here's how to find yours.", body: "A repeatable run-up is the foundation of fast bowling. Start with a consistent number of strides, keep your head still, and accelerate gradually into a strong front-foot brace.", status: "PUBLISHED", publishedAt: new Date(Date.now() - 4 * 864e5), category: "Bowling Tips", type: "BLOG" },
    { academyId, slug: "nutrition-for-young-cricketers", title: "Nutrition for young cricketers", excerpt: "Fuel the right way for long days at the ground.", body: "Hydration, complex carbs before play, and protein for recovery. Avoid sugary drinks during matches and prioritise whole foods.", status: "PUBLISHED", publishedAt: new Date(Date.now() - 5 * 864e5), category: "Nutrition", type: "BLOG" },
  ] });

  await prisma.announcement.createMany({ data: [
    { academyId, title: "Fee due reminder", body: "Monthly fees for this month are due by the 10th.", audience: "PARENTS", pinned: true },
    { academyId, title: "Holiday notice", body: "The academy will remain closed on national holidays.", audience: "ALL" },
  ] });
  await prisma.event.createMany({ data: [
    { academyId, slug: "summer-camp-2026", title: "Summer Coaching Camp 2026", type: "CAMP", description: "Intensive 4-week summer coaching for all age groups with our expert coaches.", startDate: new Date(Date.now() + 20 * 864e5), regStart: new Date(), regEnd: new Date(Date.now() + 15 * 864e5), venue: "Main Ground", capacity: 60, feeMinor: 500000, status: "OPEN" },
    { academyId, slug: "talent-hunt-2026", title: "Open Talent Hunt", type: "TALENT_HUNT", description: "Free selection trial — show your skills to our coaches and earn a scholarship.", startDate: new Date(Date.now() + 40 * 864e5), regStart: new Date(), regEnd: new Date(Date.now() + 35 * 864e5), venue: "Main Ground", capacity: 100, feeMinor: 0, status: "OPEN" },
  ] });
  const album = await prisma.galleryAlbum.create({ data: { academyId, slug: "match-day-highlights", title: "Match Day Highlights", category: "MATCH" } });
  await prisma.galleryItem.createMany({ data: [1, 2, 3, 4, 5, 6].map((i) => ({ albumId: album.id, url: `https://placehold.co/600x400?text=Match+${i}`, caption: `Match moment ${i}`, sortOrder: i })) });

  // --- Testimonials ---
  await prisma.testimonial.createMany({ data: [
    { academyId, authorName: "Suresh Sharma", role: "Parent", quote: "My son's game has transformed in six months. The coaches genuinely care and the analytics help us track real progress.", rating: 5, sortOrder: 0 },
    { academyId, authorName: "Ananya Rao", role: "Parent", quote: "Loved the transparency — I can see attendance, performance and coach feedback right from my phone.", rating: 5, sortOrder: 1 },
    { academyId, authorName: "Kabir Singh", role: "Player (U19)", quote: "The fitness program and video analysis took my bowling to the next level. Got selected for district trials!", rating: 5, sortOrder: 2 },
    { academyId, authorName: "Vivek Industries", role: "Sponsor", quote: "Proud to support an academy that develops both skill and character.", rating: 5, sortOrder: 3 },
  ] });

  // --- Sponsors ---
  await prisma.sponsor.createMany({ data: [
    { academyId, name: "Vivek Industries", logoUrl: "https://placehold.co/200x80?text=Vivek", tier: "PLATINUM", sortOrder: 0 },
    { academyId, name: "SportsGear Co", logoUrl: "https://placehold.co/200x80?text=SportsGear", tier: "GOLD", sortOrder: 1 },
    { academyId, name: "FitFuel", logoUrl: "https://placehold.co/200x80?text=FitFuel", tier: "SILVER", sortOrder: 2 },
    { academyId, name: "City Bank", logoUrl: "https://placehold.co/200x80?text=City+Bank", tier: "PARTNER", sortOrder: 3 },
  ] });

  // --- Featured videos ---
  await prisma.featuredVideo.createMany({ data: [
    { academyId, title: "Academy Highlights 2026", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", category: "HIGHLIGHTS", sortOrder: 0 },
    { academyId, title: "Batting Masterclass with our Head Coach", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", category: "TIPS", sortOrder: 1 },
    { academyId, title: "Inside a Training Session", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", category: "TRAINING", sortOrder: 2 },
  ] });

  // --- Facilities ---
  await prisma.facility.createMany({ data: [
    { academyId, name: "Turf Nets", icon: "🏟️", description: "Six all-weather turf practice nets.", sortOrder: 0 },
    { academyId, name: "Bowling Machines", icon: "🎯", description: "Programmable machines for pace and spin practice.", sortOrder: 1 },
    { academyId, name: "Fitness Center", icon: "💪", description: "Strength & conditioning gym with trainers.", sortOrder: 2 },
    { academyId, name: "Video Analysis Room", icon: "🎥", description: "Frame-by-frame technique analysis.", sortOrder: 3 },
  ] });

  // --- Achievements ---
  await prisma.achievement.createMany({ data: [
    { academyId, title: "District U16 Champions", year: 2026, level: "DISTRICT", sortOrder: 0 },
    { academyId, title: "3 players selected for State U19 camp", year: 2026, level: "STATE", sortOrder: 1 },
    { academyId, title: "Best Academy Award", year: 2025, level: "DISTRICT", sortOrder: 2 },
    { academyId, title: "1 player in National U16 probables", year: 2025, level: "NATIONAL", sortOrder: 3 },
  ] });

  // --- Leads (across sources & statuses) ---
  const lead1 = await prisma.inquiry.create({ data: { academyId, name: "Amit Kapoor", phone: "+91 99888 77665", email: "amit@example.com", subject: "Admission for my son", message: "I would like to enroll my 12-year-old. Please share details.", source: "WEBSITE_CONTACT", status: "NEW" } });
  await prisma.inquiry.create({ data: { academyId, name: "Neha Gupta", phone: "+91 98111 22334", email: "neha@example.com", subject: "Free Trial Request", message: "My daughter wants to try a session.", source: "FREE_TRIAL", interestedProgram: "U12", status: "CONTACTED", assignedToId: empUser.id } });
  await prisma.inquiry.create({ data: { academyId, name: "Rohit Malhotra", phone: "+91 97000 11223", subject: "Join Academy", message: "Interested in the U16 batch.", source: "JOIN_ACADEMY", interestedProgram: "U16", status: "INTERESTED", assignedToId: empUser.id } });
  await prisma.inquiry.create({ data: { academyId, name: "Priya Desai", phone: "+91 96000 55667", email: "priya@example.com", message: "Joined after summer camp.", source: "EVENT", interestedProgram: "U14", status: "JOINED" } });
  await prisma.leadNote.create({ data: { inquiryId: lead1.id, authorId: empUser.id, body: "Called — will visit the academy this weekend for a ground tour." } });

  // --- Scholarships / discounts ---
  await prisma.scholarship.create({ data: { academyId, playerId: players[3].id, type: "MERIT", kind: "PERCENT", value: 25, reason: "Top performer — district selection", approvedById: null } });
  await prisma.scholarship.create({ data: { academyId, playerId: players[6].id, type: "FINANCIAL", kind: "FIXED", value: 100000, reason: "Financial assistance", approvedById: null } });

  console.log("✅ Seed complete.");
  console.log("   Logins (password: Demo@1234): superadmin@ / coach@ / parent@ / player@ / employee@academy.test");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
