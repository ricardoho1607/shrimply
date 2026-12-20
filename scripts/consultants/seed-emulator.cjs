const { createRequire } = require("node:module");
const backend = createRequire(
  require("node:path").resolve(__dirname, "../../functions/package.json"),
);
const { initializeApp } = backend("firebase-admin/app");
const { getAuth } = backend("firebase-admin/auth");
const { getFirestore } = backend("firebase-admin/firestore");
const { key } = require("../../functions/consultantPolicy");
const {
  createConsultantService,
} = require("../../functions/consultantService");
async function seedLabHistory(db, today) {
  const company = db.doc("companies/blue");
  const pond = company.collection("ponds").doc("p2");
  const batch = db.batch();
  for (const days of [0, 2, 7, 9]) {
    const sampleDate = new Date(Date.parse(today)-days*86400000).toISOString().slice(0,10);
    const latest = days === 0;
    const plankton = days === 0 || days === 7;
    const reportType = plankton ? "plankton" : "water_quality";
    const labReportId = latest ? "demo-plankton" : "demo-lab-"+days;
    const row = plankton ? {
      plankton: {
        totalCellPerMl: latest ? 54000 : 48000,
        cyanophytaPercent: latest ? 24 : 8,
        chlorophytaPercent: latest ? 52 : 60,
        diatomPercent: latest ? 24 : 32,
      }
    } : {
      measurementUnits:require("../../functions/shared/labMeasurementContract").createManualLabUnits(),
      waterQuality:{phLab:8.1,salinityLab:21,nh3:days===2 ? 0.006 : 0.004,no2:0.12,alkalinityTotal:128},
    };
    const findings = latest ? [{
      id:"lab_cyanophyta_high",severity:"warning",title:"Blue-green algae is high",
      recommendation:"Compare water colour and transparency with the last sample. Recheck morning oxygen."
    }] : [];
    const fields = {companyId:"blue",reportType,sampleDate};
    batch.set(company.collection("labReports").doc(labReportId),{
      ...fields,status:"confirmed",pondResults:[{pondId:"p2",...row}]
    });
    batch.set(pond.collection("labSummaries").doc(labReportId),{
      ...fields,pondId:"p2",pondCycleId:"p2",labReportId,findings,status:latest ? "warning":"good"
    });
  }
  await batch.commit();
}
async function main() {
  if (
    process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8187" ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
  )
    throw new Error("Local emulators are required.");
  const app = initializeApp({ projectId: "demo-shrimply-agent" });
  const auth = getAuth(app),
    db = getFirestore(app);
  for (const [uid, role, companyId] of [
    ["consultant-demo", "consultant", null],
    ["owner-demo", "owner", "blue"],
  ]) {
    try {
      await auth.createUser({
        uid,
        email: `${uid}@example.invalid`,
        password: "Local-consultant-123!",
        emailVerified: true,
        displayName: role === "owner" ? "Farm Owner" : "Alex Consultant",
      });
    } catch (e) {
      if (e.code !== "auth/uid-already-exists") throw e;
    }
    await db
      .doc(`users/${uid}`)
      .set({
        uid,
        id: uid,
        name: role === "owner" ? "Farm Owner" : "Alex Consultant",
        email: `${uid}@example.invalid`,
        role,
        companyId,
        hasCompletedSetup: true,
      });
  }
  const today = require("../../functions/shared/orsonDomain/farmDate").getFarmDateKey(new Date(),"Asia/Jakarta");
  for (const [id, name, count] of [
    ["blue", "Blue Farm", 4],
    ["sunrise", "Sunrise Aquaculture", 3],
    ["green", "Green Farm", 3],
  ]) {
    await db
      .doc(`companies/${id}`)
      .set({
        companyName: name,
        ownerId: "owner-demo",
        teamMembers: ["owner-demo"],
        timeZone: "Asia/Jakarta",
        currency: "IDR",
        farmType: id === "green" ? "Tiger shrimp" : "Vannamei",
        primaryLocation: "Local demo",
        businessSize: "small",
      });
    await db
      .doc(`publicCompanyProfiles/${id}`)
      .set({
        companyId: id,
        companyName: name,
        isPublicProfile: true,
        isSearchable: true,
      });
    await db
      .doc(`consultantCompanies/${id}`)
      .set({
        enabled: true,
        targets: { oxygenMin: 4, phMin: 7.5, phMax: 8.5, overdueDays: 1 },
      });
    for (let i = 1; i <= count; i++) {
      const samplings = [];
      for (let day = 0; day < 14; day++) {
        if (id === "green" && day < 3) continue;
        const date = new Date(Date.parse(today) - day * 86400000)
          .toISOString()
          .slice(0, 10);
        samplings.push({
          id: `sample-${day}`,
          date,
          mbw: 12 + i - day * 0.2,
          feed: 0,
          feedData: {
            totalDailyFeed: String(57 + 3*i),
            feedingResponse: id === "sunrise" && i === 1 ? "weak" : "normal",
          },
          doMorning: id === "blue" && i === 1 ? 3.2 : 5.1 + i / 10,
          doEvening: 6.2,
          phMorning: 7.9,
          phEvening: 8.1,
          temp: 29.3,
          salinity: 21,
        });
      }
      await db
        .doc(`companies/${id}/ponds/p${i}`)
        .set({
          ...(id === "green" ? {} : {
            blockId: i < 3 ? "north" : "south", blockName: i < 3 ? "North" : "South",
          }),
          ...(id === "blue" && i === 2 ? {latestLabStatus:{
            reportType:"plankton", sampleDate:today, status:"warning", labReportId:"demo-plankton",
            mainIssue:"Blue-green algae is high",
            recommendations:["Compare water colour and transparency with the last sample. Recheck morning oxygen."]
          }} : {}),
          pondName: `Pond ${i}`,
          docStart: new Date(Date.parse(today) - 60 * 86400000)
            .toISOString()
            .slice(0, 10),
          cycleStatus: "active",
          pondArea: 2000,
          density: 80,
          initialPopulation: 160000,
          samplings,
        });
    }
    await db
      .doc(`consultantAccess/${key(id, "consultant-demo")}`)
      .set({
        companyId: id,
        companyName: name,
        consultantId: "consultant-demo",
        consultantName: "Alex Consultant",
        status: "active",
        allPonds: true,
        pondIds: [],
        permissions: {
          viewFinance: false,
          exportReports: true,
          useOrson: id === "blue",
        },
        updatedAt: Date.now(),
      });
  }
  await seedLabHistory(db,today);
  const service = createConsultantService({ db });
  await service.handle({
    auth: {
      uid: "consultant-demo",
      token: { email: "consultant-demo@example.invalid", email_verified: true },
    },
    data: { action: "list" },
  });
  console.log(
    "Seeded three fictional client farms. Local accounts: consultant-demo@example.invalid and owner-demo@example.invalid. Password: Local-consultant-123!",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
