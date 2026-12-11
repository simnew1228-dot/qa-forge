'use strict';
const { quiz } = require('../quiz');

/*
 * CareClinic: migrating patient records from a legacy PostgreSQL system to a MongoDB
 * document store. Every person, drug and id below is fictional (example.test e-mails,
 * NID-TEST national ids, invented drug names).
 *
 * Planted defects
 *   Source (seedSql):  duplicate patients that differ only by case or spaces (1001/1011, 1003/1012);
 *                      appointments of deleted doctor 4 (5009, 5014);
 *                      prescriptions that end before they start (7003, 7007).
 *   Target (seedMongo): patient 1008 missing and rehearsal record 9001 left over (counts still match: 12 = 12);
 *                      appointment 5006 stored as local time labelled UTC (+1 hour);
 *                      P-1005 still holds the unmasked national id;
 *                      per-doctor appointment counts differ (D-1 5/4, D-2 4/3 because cancelled 5007 was dropped, D-4 2/1).
 */

// ------------------------------------------------------------------ datasets
const seedSql = `
CREATE TABLE doctors (
  id int PRIMARY KEY,
  full_name text NOT NULL,
  specialty text NOT NULL
);
CREATE TABLE patients (
  id int PRIMARY KEY,
  full_name text,
  birth_date date,
  national_id text,
  email text
);
CREATE TABLE appointments (
  id int PRIMARY KEY,
  patient_id int,
  doctor_id int,
  starts_at timestamp,
  status text
);
CREATE TABLE prescriptions (
  id int PRIMARY KEY,
  patient_id int,
  drug text,
  start_date date,
  end_date date
);

-- Doctor 4 (Dr. Felix Stub) was hard-deleted in 2025; the legacy schema has no foreign keys.
INSERT INTO doctors VALUES
  (1, 'Dr. Mira Sample', 'General practice'),
  (2, 'Dr. Otto Example', 'Cardiology'),
  (3, 'Dr. Lena Mock', 'Dermatology'),
  (5, 'Dr. Nora Fixture', 'Pediatrics');

INSERT INTO patients VALUES
  (1001, 'Alice Testwell', '1984-02-11', 'NID-TEST-1001', 'alice.testwell@example.test'),
  (1002, 'Bruno Sampleman', '1975-07-30', 'NID-TEST-1002', 'bruno.sampleman@example.test'),
  (1003, 'Carla Demo', '1990-12-05', 'NID-TEST-1003', 'carla.demo@example.test'),
  (1004, 'Dario Fixture', '1968-03-22', 'NID-TEST-1004', 'dario.fixture@example.test'),
  (1005, 'Elena Mockford', '2001-09-14', 'NID-TEST-1005', 'elena.mockford@example.test'),
  (1006, 'Farid Stubbs', '1959-11-01', 'NID-TEST-1006', 'farid.stubbs@example.test'),
  (1007, 'Greta Placeholder', '1993-06-18', 'NID-TEST-1007', 'greta.placeholder@example.test'),
  (1008, 'Hugo Dummy', '1980-01-27', 'NID-TEST-1008', 'hugo.dummy@example.test'),
  (1009, 'Ines Van Testen', '1972-04-09', 'NID-TEST-1009', 'ines.vantesten@example.test'),
  (1010, 'Jonas Exampleton', '2015-08-03', 'NID-TEST-1010', 'parent.exampleton@example.test'),
  (1011, 'alice  testwell ', '1984-02-11', 'NID-TEST-1001', 'Alice.Testwell@Example.test'),
  (1012, 'CARLA DEMO', '1990-12-05', 'NID-TEST-1003', 'carla.demo@example.test');

-- starts_at is clinic local time (UTC+1 in January and February), without a time zone.
INSERT INTO appointments VALUES
  (5001, 1001, 1, '2026-01-12 09:00', 'completed'),
  (5002, 1001, 2, '2026-02-03 14:30', 'booked'),
  (5003, 1002, 2, '2026-01-13 10:15', 'completed'),
  (5004, 1003, 3, '2026-01-14 11:00', 'completed'),
  (5005, 1004, 1, '2026-01-15 08:45', 'completed'),
  (5006, 1005, 1, '2026-01-19 16:00', 'completed'),
  (5007, 1006, 2, '2026-01-20 09:30', 'cancelled'),
  (5008, 1007, 5, '2026-01-21 13:00', 'completed'),
  (5009, 1008, 4, '2026-01-22 10:00', 'completed'),
  (5010, 1008, 1, '2026-02-05 11:30', 'booked'),
  (5011, 1009, 3, '2026-01-23 15:45', 'completed'),
  (5012, 1010, 5, '2026-01-26 09:15', 'completed'),
  (5013, 1010, 5, '2026-02-09 09:15', 'booked'),
  (5014, 1002, 4, '2026-01-27 12:00', 'completed'),
  (5015, 1011, 1, '2026-01-28 10:30', 'completed'),
  (5016, 1012, 3, '2026-01-29 14:00', 'booked'),
  (5017, 1006, 2, '2026-02-10 08:00', 'booked'),
  (5018, 1004, 5, '2026-02-11 17:30', 'booked');

INSERT INTO prescriptions VALUES
  (7001, 1001, 'Examplamol 500 mg', '2026-01-12', '2026-01-19'),
  (7002, 1002, 'Testopril 10 mg', '2026-01-13', NULL),
  (7003, 1003, 'Mockacillin 250 mg', '2026-01-14', '2026-01-04'),
  (7004, 1005, 'Samplezol 20 mg', '2026-01-19', '2026-02-18'),
  (7005, 1007, 'Fixturin cream', '2026-01-21', '2026-01-28'),
  (7006, 1009, 'Demodex 5 mg', '2026-01-23', NULL),
  (7007, 1010, 'Placebon syrup', '2026-01-26', '2025-01-31'),
  (7008, 1004, 'Stubamine 50 mg', '2026-01-15', '2026-01-15');
`;

const appt = (legacyId, doctorId, startsAt, status) => ({ legacyId, doctorId, startsAt, status });
const patient = (legacyId, firstName, lastName, birthDate, nationalId, email, appointments) => ({
  _id: `P-${legacyId}`, legacyId, firstName, lastName, birthDate, nationalId, email, appointments,
});

const seedMongo = {
  doctors: [
    { _id: 'D-1', legacyId: 1, name: 'Dr. Mira Sample', specialty: 'General practice' },
    { _id: 'D-2', legacyId: 2, name: 'Dr. Otto Example', specialty: 'Cardiology' },
    { _id: 'D-3', legacyId: 3, name: 'Dr. Lena Mock', specialty: 'Dermatology' },
    { _id: 'D-5', legacyId: 5, name: 'Dr. Nora Fixture', specialty: 'Pediatrics' },
  ],
  patients: [
    patient(1001, 'Alice', 'Testwell', '1984-02-11', '*****1001', 'alice.testwell@example.test', [
      appt(5001, 'D-1', '2026-01-12T08:00:00.000Z', 'completed'),
      appt(5002, 'D-2', '2026-02-03T13:30:00.000Z', 'booked'),
    ]),
    patient(1002, 'Bruno', 'Sampleman', '1975-07-30', '*****1002', 'bruno.sampleman@example.test', [
      appt(5003, 'D-2', '2026-01-13T09:15:00.000Z', 'completed'),
      appt(5014, 'D-4', '2026-01-27T11:00:00.000Z', 'completed'),
    ]),
    patient(1003, 'Carla', 'Demo', '1990-12-05', '*****1003', 'carla.demo@example.test', [
      appt(5004, 'D-3', '2026-01-14T10:00:00.000Z', 'completed'),
    ]),
    patient(1004, 'Dario', 'Fixture', '1968-03-22', '*****1004', 'dario.fixture@example.test', [
      appt(5005, 'D-1', '2026-01-15T07:45:00.000Z', 'completed'),
      appt(5018, 'D-5', '2026-02-11T16:30:00.000Z', 'booked'),
    ]),
    // Defects: national id not masked, and 16:00 local was stored as 16:00 UTC (should be 15:00 UTC).
    patient(1005, 'Elena', 'Mockford', '2001-09-14', 'NID-TEST-1005', 'elena.mockford@example.test', [
      appt(5006, 'D-1', '2026-01-19T16:00:00.000Z', 'completed'),
    ]),
    // Defect: cancelled appointment 5007 was silently dropped.
    patient(1006, 'Farid', 'Stubbs', '1959-11-01', '*****1006', 'farid.stubbs@example.test', [
      appt(5017, 'D-2', '2026-02-10T07:00:00.000Z', 'booked'),
    ]),
    patient(1007, 'Greta', 'Placeholder', '1993-06-18', '*****1007', 'greta.placeholder@example.test', [
      appt(5008, 'D-5', '2026-01-21T12:00:00.000Z', 'completed'),
    ]),
    // Defect: patient 1008 (and appointments 5009, 5010) never arrived.
    patient(1009, 'Ines', 'Van Testen', '1972-04-09', '*****1009', 'ines.vantesten@example.test', [
      appt(5011, 'D-3', '2026-01-23T14:45:00.000Z', 'completed'),
    ]),
    patient(1010, 'Jonas', 'Exampleton', '2015-08-03', '*****1010', 'parent.exampleton@example.test', [
      appt(5012, 'D-5', '2026-01-26T08:15:00.000Z', 'completed'),
      appt(5013, 'D-5', '2026-02-09T08:15:00.000Z', 'booked'),
    ]),
    patient(1011, 'alice', 'testwell', '1984-02-11', '*****1001', 'alice.testwell@example.test', [
      appt(5015, 'D-1', '2026-01-28T09:30:00.000Z', 'completed'),
    ]),
    patient(1012, 'CARLA', 'DEMO', '1990-12-05', '*****1003', 'carla.demo@example.test', [
      appt(5016, 'D-3', '2026-01-29T13:00:00.000Z', 'booked'),
    ]),
    // Defect: left over from a rehearsal run, has no source row.
    patient(9001, 'Rehearsal', 'Record', '2000-01-01', '*****9001', 'rehearsal.record@example.test', []),
  ],
};

// ------------------------------------------------------------------ shared reference text
const SOURCE_SCHEMA = `**Source: legacy PostgreSQL** (no foreign keys, times in clinic local time)

| Table | Columns |
|---|---|
| \`patients\` | id, full_name, birth_date, national_id, email |
| \`doctors\` | id, full_name, specialty |
| \`appointments\` | id, patient_id, doctor_id, starts_at (local, no time zone), status |
| \`prescriptions\` | id, patient_id, drug, start_date, end_date (NULL = ongoing) |`;

const TARGET_SHAPE = `**Target: MongoDB** (collections \`patients\` and \`doctors\`)

\`\`\`js
// patients
{ _id: 'P-1001', legacyId: 1001, firstName: 'Alice', lastName: 'Testwell',
  birthDate: '1984-02-11', nationalId: '*****1001', email: 'alice.testwell@example.test',
  appointments: [
    { legacyId: 5001, doctorId: 'D-1', startsAt: '2026-01-12T08:00:00.000Z', status: 'completed' },
  ] }
// doctors
{ _id: 'D-1', legacyId: 1, name: 'Dr. Mira Sample', specialty: 'General practice' }
\`\`\``;

const MAPPING = `| Source | Target | Rule |
|---|---|---|
| patients.id | legacyId, and _id = 'P-' + id | the reconciliation key |
| full_name | firstName, lastName | trim, collapse spaces, first word = firstName, the rest = lastName |
| birth_date | birthDate | unchanged, 'YYYY-MM-DD' |
| national_id | nationalId | masked: five asterisks + last 4 characters |
| email | email | trimmed and lower-cased |
| appointments (rows) | appointments (embedded array) | every row, every status, keeps its id as legacyId |
| doctor_id | appointments.doctorId | 'D-' + doctor_id |
| starts_at (clinic local) | appointments.startsAt | converted to UTC, ISO-8601 |`;

// ------------------------------------------------------------------ source documents
// Rule excerpts are constants so quiz questions and step lessons can quote them verbatim.
const MAP_M01 = '**M-01** Each source patient row shall produce exactly one document in `patients`. `legacyId` shall equal `patients.id`; `_id` shall be `P-` followed by `patients.id`.';
const MAP_M02 = '**M-02** `full_name` shall be trimmed and repeated spaces collapsed. The first word becomes `firstName`; all remaining words, joined by one space, become `lastName`. If there is only one word, `lastName` is an empty string. Letter case is kept as entered.';
const MAP_M03 = '**M-03** `birth_date` is copied unchanged to `birthDate` (ISO date, YYYY-MM-DD).';
const MAP_M04 = '**M-04** `national_id` shall be stored masked in `nationalId`: five asterisks followed by the last 4 characters (see Privacy Policy 5.1).';
const MAP_M05 = '**M-05** `email` shall be trimmed and converted to lower case. NULL stays null.';
const MAP_M06 = '**M-06** Every appointment row, whatever its status, shall be embedded in the `appointments` array of its patient\'s document, keeping `appointments.id` as `legacyId` and `status` unchanged.';
const MAP_M07 = '**M-07** `doctor_id` maps to `doctorId` = `D-` followed by `doctor_id`.';
const MAP_M08 = '**M-08** `starts_at` shall be converted to UTC using the clinic time zone (CET) and stored in `startsAt` as an ISO-8601 string.';

const DQ_RULES = `| Rule | Statement | Severity | Expected |
|---|---|---|---|
| DQ-01 | Every patient shall have a non-blank full_name, a birth_date and a national_id. | High | 0 violations |
| DQ-02 | A patient shall be registered only once. Two rows with the same birth_date and the same full_name, ignoring letter case and extra spaces, are duplicates. | High | 0 violations |
| DQ-03 | Every appointment shall reference an existing doctor. | High | 0 violations |
| DQ-04 | A prescription's end_date, when present, shall be on or after its start_date. | Medium | 0 violations |
| DQ-05 | email, when present, shall contain exactly one @ and a domain. | Low | 0 violations |`;

const RUNBOOK_RECON = `| Check | Statement | Pass when |
|---|---|---|
| R-1 | Record counts per entity, source vs target | equal |
| R-2 | Key reconciliation: source ids vs target legacyIds | 0 missing and 0 extra |
| R-3 | Appointment counts per doctor, source vs target | equal for every doctor |
| R-4 | Privacy scan: nationalId in every patient document | 0 unmasked values |
| R-5 | Field-level reconciliation on all migrated patients | 0 changed fields |`;

const PRIVACY_51 = '**5.1** A national identity number shall never be stored, displayed or logged in clear text outside the identity vault. Systems that need it for identification shall hold the masked form only: five asterisks followed by the last four characters.';

const DOCS = [
  {
    id: 'dd-legacy',
    type: 'Data dictionary',
    title: 'Legacy patient system: data dictionary v3.2 (extract)',
    md: `**CareClinic Legacy Patient System. Data Dictionary v3.2 (extract)**
Owner: Medical Records IT. Database: PostgreSQL 11, schema \`clinic\`. Last reviewed: 2025-11-03.

| Table | Column | Type | Null | Description and rules |
|---|---|---|---|---|
| patients | id | int | no | Primary key, assigned by the system. |
| patients | full_name | text | yes (1) | Given name(s) then family name, as typed at reception. |
| patients | birth_date | date | yes (1) | Date of birth. |
| patients | national_id | text | yes (1) | National identity number. Sensitive: see Privacy Policy section 5. |
| patients | email | text | yes | Free text, not validated. |
| doctors | id | int | no | Primary key. |
| doctors | full_name, specialty | text | no | Doctors who leave the clinic are deleted (hard delete). |
| appointments | id | int | no | Primary key. |
| appointments | patient_id | int | no | Refers to patients.id (not enforced). |
| appointments | doctor_id | int | no | Refers to doctors.id (not enforced). |
| appointments | starts_at | timestamp | no | Local clinic time at the site, stored without time zone. |
| appointments | status | text | no | One of: booked, completed, cancelled, no_show. |
| prescriptions | patient_id | int | no | Refers to patients.id (not enforced). |
| prescriptions | start_date, end_date | date | end: yes | end_date NULL means ongoing; otherwise on or after start_date. |

(1) Mandatory at reception since 2019, but not enforced by the database.

**Known limitations**
1. The schema has no foreign keys. Deleting a doctor does not delete or reassign their appointments.
2. Reception can register a returning patient again; there is no uniqueness check on name or national id.
3. Times are stored as local wall-clock time. The clinic observes Central European Time with summer time.`,
    plain: [
      'When a patient is registered, the system should hold a name, birth date and national id, but the database does not force it, so blanks are possible.',
      'When a doctor leaves, their row is deleted and their appointments keep pointing at a doctor that no longer exists.',
      'When a returning patient is registered again, nothing stops a second row for the same person.',
      'When an appointment is stored, its time is clinic wall-clock time: UTC+1 in winter, UTC+2 in summer.',
      'When a prescription has no end date it is ongoing; when it has one, it must not be before the start date.',
    ],
    tests: [
      'Query patients with a blank name, a missing birth date or a missing national id: expect 0 rows',
      'Find appointments whose doctor_id has no doctors row (LEFT JOIN ... IS NULL)',
      'Group patients by normalised name and birth date to find duplicate registrations',
      'Find prescriptions whose end_date is before start_date; ongoing (NULL) and same-day ones must not be reported',
      'Pick winter and summer appointments to test the time-zone conversion',
    ],
    unlockedBy: 'design-quality',
  },
  {
    id: 'schema-target',
    type: 'Data dictionary',
    title: 'New backend: patient document schema v1.0',
    md: `**CareClinic Backend. MongoDB Collection \`patients\`. Schema v1.0**
Validator applied at load time. All fields required unless marked optional.

\`\`\`json
{
  "_id":        { "type": "string", "pattern": "^P-[0-9]+$" },
  "legacyId":   { "type": "int", "unique": true, "description": "patients.id in the legacy system" },
  "firstName":  { "type": "string" },
  "lastName":   { "type": "string", "description": "may be empty" },
  "birthDate":  { "type": "string", "format": "YYYY-MM-DD" },
  "nationalId": { "type": "string", "pattern": "^[*]{5}.{4}$", "description": "masked only" },
  "email":      { "type": ["string", "null"], "format": "lower case" },
  "appointments": {
    "type": "array",
    "items": {
      "legacyId": { "type": "int", "unique": true },
      "doctorId": { "type": "string", "pattern": "^D-[0-9]+$", "ref": "doctors._id" },
      "startsAt": { "type": "string", "format": "ISO-8601 UTC, e.g. 2026-01-12T08:00:00.000Z" },
      "status":   { "enum": ["booked", "completed", "cancelled", "no_show"] }
    }
  }
}
\`\`\`

Collection \`doctors\`: \`{ _id: 'D-<id>', legacyId, name, specialty }\`.

Note: the validator checks the shape of each document only. It does not check that a \`doctorId\` exists in \`doctors\`
or that every legacy row arrived.`,
    plain: [
      'When a patient document is loaded, it must carry the legacy id, and no two documents may share one.',
      'When a national id is stored, only the masked form (five asterisks and four characters) is allowed.',
      'When an appointment is stored, its time must be in UTC and its doctorId must point to a doctors document.',
      'When the validator passes, that only proves the shape: completeness and references still need separate checks.',
    ],
    tests: [
      'Scan every patient document for a nationalId that does not match five asterisks plus four characters',
      'Check that every appointments.doctorId exists in doctors (a dangling D-4 must be reported)',
      'Check that legacyId values are unique across documents',
      'Compare the set of legacyIds with the source ids (the validator cannot see missing documents)',
    ],
    unlockedBy: 'plan-reading',
  },
  {
    id: 'map-spec',
    type: 'Mapping specification',
    title: 'Wave 1 source-to-target mapping specification v1.4',
    md: `**CareClinic Migration Wave 1. Source-to-Target Mapping Specification v1.4**
Status: signed off by Medical Records (data owner) and the Platform team. Applies to the nightly batch \`cc-migrate\`.

**1. Scope.** Wave 1 migrates patients, doctors and appointments. Prescriptions follow in wave 2 and are out
of scope for this specification.

**2. Keys**
- ${MAP_M01}

**3. Patient fields**
- ${MAP_M02}
- ${MAP_M03}
- ${MAP_M04}
- ${MAP_M05}

**4. Appointments**
- ${MAP_M06}
- ${MAP_M07}
- ${MAP_M08}

**5. Doctors**
- **M-09** Each doctor row produces one document in \`doctors\` with \`_id\` = \`D-\` followed by \`id\`.`,
    plain: [
      'When a legacy patient row exists, the new store must contain exactly one document with that id as legacyId.',
      'When a name is migrated, the system must trim it, collapse spaces, use the first word as first name and the rest as last name, keeping the original case.',
      'When a national id is migrated, the system must store only five asterisks and the last four characters.',
      'When an appointment is migrated, it must be embedded in its patient whatever its status, including cancelled ones.',
      'When an appointment time is migrated, the system must convert clinic local time to UTC. Ambiguous: "CET" may mean a fixed UTC+1 or Central European time with summer time (UTC+2). Ask the analyst.',
      'Missing: the spec does not say what happens to an appointment whose doctor no longer exists. Ask the data owner.',
    ],
    tests: [
      'Key reconciliation: every source id once in the target, no extra legacyIds',
      'Name split edge cases: extra spaces, multi-word last name, single-word name, lower-case entry',
      'Masking: every nationalId has the form *****1234',
      'Count appointments per doctor and per status, including cancelled',
      'Winter appointment converts with minus 1 hour; summer appointment with minus 2 hours (once the analyst confirms)',
      'Orphan appointment (deleted doctor): document the behaviour and get a decision',
    ],
    unlockedBy: 'plan-reading',
  },
  {
    id: 'dq-rules',
    type: 'Data quality rules',
    title: 'Data-quality rules for the migration (DQ-01 to DQ-05)',
    md: `**CareClinic Data Governance. Data-Quality Rules for Migration Wave 1**
Each rule is run on the frozen source snapshot before the load. A rule is met when it returns no violating rows.
Violations are reported to the data owner, who decides: fix in source, migrate as is, or exclude.

${DQ_RULES}

Rules DQ-01 to DQ-04 must be met, or have a recorded data-owner decision, before the go/no-go call.`,
    plain: [
      'When a patient is missing a name, birth date or national id, that row is a violation to report.',
      'When two patients share a birth date and their names match after ignoring case and extra spaces, they are duplicates.',
      'When an appointment points to a doctor that does not exist, it is a violation.',
      'When a prescription ends before it starts, it is a violation; ongoing and same-day ones are fine.',
      'When any of DQ-01 to DQ-04 has violations, the data owner must decide before go/no-go.',
    ],
    tests: [
      'Run each rule as a query that lists violating rows; expected result: 0 rows',
      'DQ-02 with case and spacing variants of the same name and birth date',
      'DQ-04 boundaries: same-day end (valid), NULL end (valid), one day before start (invalid)',
      'Report each violated rule with counts and sample ids to the data owner',
    ],
    unlockedBy: 'src-integrity',
  },
  {
    id: 'privacy-policy',
    type: 'Compliance',
    title: 'Health-data protection policy, section 5 (extract)',
    md: `**CareClinic Health-Data Protection Policy v2.1. Section 5: Identifiers and Access**

${PRIVACY_51}

**5.2** Access to patient data follows the minimum-necessary principle: staff and systems receive only the fields their task
requires. Reception sees masked identifiers; only the identity vault holds full values.

**5.3** Non-production environments (development, test, rehearsal) shall not contain real patient data. Masked production
copies require written approval of the Data Protection Officer (DPO).

**5.4** Any clear-text identity number found outside the vault is a privacy incident. It shall be reported to the DPO within
24 hours, and the affected system shall not go live until the value is removed and the cause is fixed.

**5.5** Tickets, logs, screenshots and reports shall not contain patient names, birth dates or identity numbers. Use technical ids.`,
    plain: [
      'When any system outside the vault stores a national id, it must be masked: five asterisks and the last four characters.',
      'When a person or system accesses patient data, they must get only the fields their task needs.',
      'When a test or rehearsal environment is set up, it must not contain real patients unless the DPO approved a masked copy.',
      'When a clear-text identity number is found, it must be reported to the DPO within 24 hours and blocks go-live.',
      'When writing a bug report or log, use technical ids, never names, birth dates or identity numbers.',
    ],
    tests: [
      'Scan all patient documents for unmasked national ids: expected 0',
      'Check that application logs of the batch do not print national ids',
      'Review bug reports and evidence: only technical ids',
      'Verify the rehearsal environment holds synthetic data only',
    ],
    unlockedBy: 'plan-risks',
  },
  {
    id: 'runbook',
    type: 'Batch schedule',
    title: 'Cut-over runbook and batch schedule',
    md: `**Migration Wave 1. Cut-over Runbook v0.9**
Window: Saturday 22:00 to Sunday 02:00 (4 hours). Decision maker: Head of Clinical Operations.

| Time | Step | Owner |
|---|---|---|
| 22:00 | Legacy system set to read-only; snapshot taken; source counts recorded | DBA |
| 22:15 | \`cc-migrate\` extract, transform, load | Platform |
| 00:45 | Reconciliation checks R-1 to R-5 | QA |
| 01:30 | Go/no-go call | Head of Clinical Operations |
| 01:30 to 02:00 | Go: open the new backend. No-go: rollback | Platform |

**Reconciliation criteria**

${RUNBOOK_RECON}

**Rollback.** Re-enable writes on the legacy system and switch the reception app back; the new store is kept, untouched,
for analysis. Rollback must complete within 30 minutes and is rehearsed at least once at full volume.

**Rehearsals.** At least one full-volume rehearsal on approved test data; the load (22:15 to 00:45 step) must take
under 2 h 30 min.`,
    plain: [
      'When the window opens, the legacy system must become read-only and its counts must be recorded first.',
      'When the load finishes, QA must run checks R-1 to R-5 and every one must pass for a go.',
      'When any check fails at 01:30, the team must roll back within 30 minutes, keeping the new store for analysis.',
      'When rehearsing, the load must finish in under 2 h 30 min at full volume.',
    ],
    tests: [
      'R-1 and R-2: counts and key comparison (equal counts alone are not enough)',
      'R-3: per-doctor appointment counts',
      'R-4: privacy scan on nationalId',
      'R-5: field-level reconciliation script',
      'Time the full-volume rehearsal and the rollback',
    ],
    unlockedBy: 'plan-strategy',
  },
  {
    id: 'test-data',
    type: 'Test data guideline',
    title: 'Test data guideline: synthetic patients only',
    md: `**CareClinic QA. Test Data Guideline v1.2**

**TD-1** Test and rehearsal data shall be synthetic. Names come from the approved fictional list, e-mails use the
\`example.test\` domain, national ids use the \`NID-TEST-\` prefix, drugs use invented names.

**TD-2** Synthetic data shall cover the edge cases of the mapping: multi-word family names, single names, extra spaces,
names in different letter case, winter and summer appointment times, ongoing prescriptions (no end date),
every appointment status.

**TD-3** Planted defects (duplicates, orphans, invalid dates) shall be documented so every check has a known expected result.

**TD-4** Evidence (query results, screenshots, bug reports) shall reference technical ids only, also for synthetic data,
so that the same habit protects real data in production.`,
    plain: [
      'When test data is created, it must be fictional and recognisable as such (example.test, NID-TEST-).',
      'When test data is designed, it must include the edge cases each mapping rule can get wrong.',
      'When defects are planted, they must be documented with the expected result of each check.',
      'When evidence is recorded, it must use technical ids only, even for fictional patients.',
    ],
    tests: [
      'Check the dataset contains a multi-word family name, a single name and names with extra spaces',
      'Check the dataset contains winter and summer appointments and every status',
      'Review each bug report: counts and ids, no names or identity numbers',
    ],
    unlockedBy: 'report-bugs',
  },
];

const sqlStep = (o) => ({ kind: 'sql', difficulty: 'hard', concept: 'execute', stage: 'execute', seedSql, ...o, instructions: `${o.instructions}\n\n${SOURCE_SCHEMA}` });
const mongoStep = ({ starter, ...o }) => ({
  kind: 'mongo', difficulty: 'hard', concept: 'execute', stage: 'execute', seedMongo, ...o,
  starter: { mongodb: starter }, instructions: `${o.instructions}\n\n${TARGET_SHAPE}`,
});
const quizStep = (stage, difficulty, { artifact, ...o }) => ({ ...quiz({ ...o, difficulty, concept: stage }), stage, artifact });

// ------------------------------------------------------------------ implement step (js + python)
const RECONCILE_TESTS_JS = `const { reconcile } = require('./solution');

const row = (id, fullName, birthDate, email) => ({ id, full_name: fullName, birth_date: birthDate, email });
const doc = (legacyId, firstName, lastName, birthDate, email) => ({ _id: 'P-' + legacyId, legacyId, firstName, lastName, birthDate, email });
const clean = { missing: [], extra: [], changed: [] };

test('identical data has no differences', () => {
  expect(reconcile([row(1, 'Ada Sample', '1990-01-02', 'ada@example.test')], [doc(1, 'Ada', 'Sample', '1990-01-02', 'ada@example.test')])).toEqual(clean);
});

test('empty source and target have no differences', () => {
  expect(reconcile([], [])).toEqual(clean);
});

test('a source row without a target document is missing', () => {
  const src = [row(1, 'Ada Sample', '1990-01-02', 'ada@example.test'), row(2, 'Bo Mock', '1985-05-05', 'bo@example.test')];
  expect(reconcile(src, [doc(1, 'Ada', 'Sample', '1990-01-02', 'ada@example.test')])).toEqual({ missing: [2], extra: [], changed: [] });
});

test('a target document without a source row is extra', () => {
  const tgt = [doc(9001, 'Rehearsal', 'Record', '2000-01-01', 'r@example.test'), doc(1, 'Ada', 'Sample', '1990-01-02', 'ada@example.test')];
  expect(reconcile([row(1, 'Ada Sample', '1990-01-02', 'ada@example.test')], tgt)).toEqual({ missing: [], extra: [9001], changed: [] });
});

test('missing and extra ids are sorted ascending', () => {
  const src = [row(30, 'C C', '2000-01-01', null), row(10, 'A A', '2000-01-01', null), row(20, 'B B', '2000-01-01', null)];
  const tgt = [doc(95, 'X', 'X', '2000-01-01', null), doc(20, 'B', 'B', '2000-01-01', null), doc(91, 'Y', 'Y', '2000-01-01', null)];
  expect(reconcile(src, tgt)).toEqual({ missing: [10, 30], extra: [91, 95], changed: [] });
});

test('extra spaces and multi-word last names are split correctly', () => {
  const src = [row(7, '  Ines   Van  Testen ', '1972-04-09', 'ines@example.test')];
  expect(reconcile(src, [doc(7, 'Ines', 'Van Testen', '1972-04-09', 'ines@example.test')])).toEqual(clean);
});

test('a single-word name has an empty lastName', () => {
  expect(reconcile([row(8, 'Mononym', '1999-09-09', 'm@example.test')], [doc(8, 'Mononym', '', '1999-09-09', 'm@example.test')])).toEqual(clean);
});

test('email is compared trimmed and lower-cased', () => {
  expect(reconcile([row(1, 'Ada Sample', '1990-01-02', ' Ada@Example.TEST ')], [doc(1, 'Ada', 'Sample', '1990-01-02', 'ada@example.test')])).toEqual(clean);
});

test('a null source email expects a null target email', () => {
  expect(reconcile([row(1, 'Ada Sample', '1990-01-02', null)], [doc(1, 'Ada', 'Sample', '1990-01-02', null)])).toEqual(clean);
});

test('a changed field reports id, field, expected and actual', () => {
  const r = reconcile([row(1, 'Ada Sample', '1990-01-02', 'ada@example.test')], [doc(1, 'Ada', 'Sample', '1990-02-01', 'ada@example.test')]);
  expect(r).toEqual({ missing: [], extra: [], changed: [{ id: 1, field: 'birthDate', expected: '1990-01-02', actual: '1990-02-01' }] });
});

test('a field missing in the target document is reported with actual null', () => {
  const d = doc(1, 'Ada', 'Sample', '1990-01-02', 'ada@example.test');
  delete d.email;
  expect(reconcile([row(1, 'Ada Sample', '1990-01-02', 'ada@example.test')], [d]).changed).toEqual([{ id: 1, field: 'email', expected: 'ada@example.test', actual: null }]);
});

test('letter case of names matters (no silent fixing)', () => {
  const r = reconcile([row(5, 'Ada Sample', '1990-01-02', 'ada@example.test')], [doc(5, 'ada', 'sample', '1990-01-02', 'ada@example.test')]);
  expect(r.changed).toEqual([
    { id: 5, field: 'firstName', expected: 'Ada', actual: 'ada' },
    { id: 5, field: 'lastName', expected: 'Sample', actual: 'sample' },
  ]);
});

test('changes are sorted by id, then in the order firstName, lastName, birthDate, email', () => {
  const src = [row(2, 'Bo Mock', '1985-05-05', 'bo@example.test'), row(1, 'Ada Sample', '1990-01-02', 'ada@example.test')];
  const tgt = [doc(2, 'Bob', 'Mock', '1985-05-05', 'other@example.test'), doc(1, 'Ada', 'Sampel', '1990-01-02', 'ada@example.test')];
  expect(reconcile(src, tgt).changed).toEqual([
    { id: 1, field: 'lastName', expected: 'Sample', actual: 'Sampel' },
    { id: 2, field: 'firstName', expected: 'Bo', actual: 'Bob' },
    { id: 2, field: 'email', expected: 'bo@example.test', actual: 'other@example.test' },
  ]);
});

test('a realistic batch: missing, extra and changed together', () => {
  const src = [
    row(1001, 'Alice Testwell', '1984-02-11', 'alice.testwell@example.test'),
    row(1005, 'Elena Mockford', '2001-09-14', 'elena.mockford@example.test'),
    row(1008, 'Hugo Dummy', '1980-01-27', 'hugo.dummy@example.test'),
  ];
  const tgt = [
    doc(1001, 'Alice', 'Testwell', '1984-02-11', 'alice.testwell@example.test'),
    doc(1005, 'Elena', 'Mockford', '2001-09-15', 'elena.mockford@example.test'),
    doc(9001, 'Rehearsal', 'Record', '2000-01-01', 'rehearsal.record@example.test'),
  ];
  expect(reconcile(src, tgt)).toEqual({
    missing: [1008],
    extra: [9001],
    changed: [{ id: 1005, field: 'birthDate', expected: '2001-09-14', actual: '2001-09-15' }],
  });
});
`;

const RECONCILE_TESTS_PY = `from solution import reconcile


def row(id, full_name, birth_date, email):
    return {"id": id, "full_name": full_name, "birth_date": birth_date, "email": email}


def doc(legacy_id, first, last, birth_date, email):
    return {"_id": "P-" + str(legacy_id), "legacyId": legacy_id, "firstName": first, "lastName": last, "birthDate": birth_date, "email": email}


CLEAN = {"missing": [], "extra": [], "changed": []}


def test_identical_data_has_no_differences():
    assert reconcile([row(1, "Ada Sample", "1990-01-02", "ada@example.test")], [doc(1, "Ada", "Sample", "1990-01-02", "ada@example.test")]) == CLEAN


def test_empty_source_and_target_have_no_differences():
    assert reconcile([], []) == CLEAN


def test_source_row_without_target_document_is_missing():
    src = [row(1, "Ada Sample", "1990-01-02", "ada@example.test"), row(2, "Bo Mock", "1985-05-05", "bo@example.test")]
    assert reconcile(src, [doc(1, "Ada", "Sample", "1990-01-02", "ada@example.test")]) == {"missing": [2], "extra": [], "changed": []}


def test_target_document_without_source_row_is_extra():
    tgt = [doc(9001, "Rehearsal", "Record", "2000-01-01", "r@example.test"), doc(1, "Ada", "Sample", "1990-01-02", "ada@example.test")]
    assert reconcile([row(1, "Ada Sample", "1990-01-02", "ada@example.test")], tgt) == {"missing": [], "extra": [9001], "changed": []}


def test_missing_and_extra_ids_are_sorted_ascending():
    src = [row(30, "C C", "2000-01-01", None), row(10, "A A", "2000-01-01", None), row(20, "B B", "2000-01-01", None)]
    tgt = [doc(95, "X", "X", "2000-01-01", None), doc(20, "B", "B", "2000-01-01", None), doc(91, "Y", "Y", "2000-01-01", None)]
    assert reconcile(src, tgt) == {"missing": [10, 30], "extra": [91, 95], "changed": []}


def test_extra_spaces_and_multi_word_last_names_are_split_correctly():
    src = [row(7, "  Ines   Van  Testen ", "1972-04-09", "ines@example.test")]
    assert reconcile(src, [doc(7, "Ines", "Van Testen", "1972-04-09", "ines@example.test")]) == CLEAN


def test_single_word_name_has_empty_last_name():
    assert reconcile([row(8, "Mononym", "1999-09-09", "m@example.test")], [doc(8, "Mononym", "", "1999-09-09", "m@example.test")]) == CLEAN


def test_email_is_compared_trimmed_and_lower_cased():
    assert reconcile([row(1, "Ada Sample", "1990-01-02", " Ada@Example.TEST ")], [doc(1, "Ada", "Sample", "1990-01-02", "ada@example.test")]) == CLEAN


def test_null_source_email_expects_null_target_email():
    assert reconcile([row(1, "Ada Sample", "1990-01-02", None)], [doc(1, "Ada", "Sample", "1990-01-02", None)]) == CLEAN


def test_changed_field_reports_id_field_expected_and_actual():
    r = reconcile([row(1, "Ada Sample", "1990-01-02", "ada@example.test")], [doc(1, "Ada", "Sample", "1990-02-01", "ada@example.test")])
    assert r == {"missing": [], "extra": [], "changed": [{"id": 1, "field": "birthDate", "expected": "1990-01-02", "actual": "1990-02-01"}]}


def test_field_missing_in_target_is_reported_with_actual_none():
    d = doc(1, "Ada", "Sample", "1990-01-02", "ada@example.test")
    del d["email"]
    r = reconcile([row(1, "Ada Sample", "1990-01-02", "ada@example.test")], [d])
    assert r["changed"] == [{"id": 1, "field": "email", "expected": "ada@example.test", "actual": None}]


def test_letter_case_of_names_matters():
    r = reconcile([row(5, "Ada Sample", "1990-01-02", "ada@example.test")], [doc(5, "ada", "sample", "1990-01-02", "ada@example.test")])
    assert r["changed"] == [
        {"id": 5, "field": "firstName", "expected": "Ada", "actual": "ada"},
        {"id": 5, "field": "lastName", "expected": "Sample", "actual": "sample"},
    ]


def test_changes_are_sorted_by_id_then_field_order():
    src = [row(2, "Bo Mock", "1985-05-05", "bo@example.test"), row(1, "Ada Sample", "1990-01-02", "ada@example.test")]
    tgt = [doc(2, "Bob", "Mock", "1985-05-05", "other@example.test"), doc(1, "Ada", "Sampel", "1990-01-02", "ada@example.test")]
    assert reconcile(src, tgt)["changed"] == [
        {"id": 1, "field": "lastName", "expected": "Sample", "actual": "Sampel"},
        {"id": 2, "field": "firstName", "expected": "Bo", "actual": "Bob"},
        {"id": 2, "field": "email", "expected": "bo@example.test", "actual": "other@example.test"},
    ]


def test_realistic_batch_missing_extra_and_changed_together():
    src = [
        row(1001, "Alice Testwell", "1984-02-11", "alice.testwell@example.test"),
        row(1005, "Elena Mockford", "2001-09-14", "elena.mockford@example.test"),
        row(1008, "Hugo Dummy", "1980-01-27", "hugo.dummy@example.test"),
    ]
    tgt = [
        doc(1001, "Alice", "Testwell", "1984-02-11", "alice.testwell@example.test"),
        doc(1005, "Elena", "Mockford", "2001-09-15", "elena.mockford@example.test"),
        doc(9001, "Rehearsal", "Record", "2000-01-01", "rehearsal.record@example.test"),
    ]
    assert reconcile(src, tgt) == {
        "missing": [1008],
        "extra": [9001],
        "changed": [{"id": 1005, "field": "birthDate", "expected": "2001-09-14", "actual": "2001-09-15"}],
    }
`;

const RECONCILE_STARTER_JS = `/**
 * Reconciles legacy patient rows (PostgreSQL) against migrated patient documents (MongoDB).
 *
 * sourceRows: [{ id, full_name, birth_date, email }]
 * targetDocs: [{ _id, legacyId, firstName, lastName, birthDate, email }]
 * returns:    { missing: [ids], extra: [legacyIds], changed: [{ id, field, expected, actual }] }
 */
const FIELDS = ['firstName', 'lastName', 'birthDate', 'email'];

/** What the migrated document SHOULD contain for one source row. */
function expectedDoc(row) {
  // TODO 1: split full_name (trim, collapse spaces): first word = firstName, the rest = lastName ('' if none)
  // TODO 2: birthDate = birth_date unchanged; email trimmed and lower-cased (null stays null)
  return {};
}

function reconcile(sourceRows, targetDocs) {
  const missing = [];
  const extra = [];
  const changed = [];
  // TODO 3: index the target documents by legacyId (a Map is handy)
  // TODO 4: walk the source rows sorted by id: missing, or compare FIELDS in order
  //         (a field absent from the document counts as null)
  // TODO 5: target legacyIds that have no source row are extra (sorted ascending)
  return { missing, extra, changed };
}

module.exports = { reconcile };
`;

const RECONCILE_SOLUTION_JS = `/**
 * Reconciles legacy patient rows (PostgreSQL) against migrated patient documents (MongoDB).
 *
 * sourceRows: [{ id, full_name, birth_date, email }]
 * targetDocs: [{ _id, legacyId, firstName, lastName, birthDate, email }]
 * returns:    { missing: [ids], extra: [legacyIds], changed: [{ id, field, expected, actual }] }
 */
const FIELDS = ['firstName', 'lastName', 'birthDate', 'email'];

/** What the migrated document SHOULD contain for one source row. */
function expectedDoc(row) {
  const words = String(row.full_name || '').trim().split(/\\s+/).filter(Boolean);
  return {
    firstName: words[0] || '',
    lastName: words.slice(1).join(' '),
    birthDate: row.birth_date,
    email: row.email == null ? null : row.email.trim().toLowerCase(),
  };
}

function reconcile(sourceRows, targetDocs) {
  const missing = [];
  const extra = [];
  const changed = [];
  const byId = new Map(targetDocs.map((d) => [d.legacyId, d]));
  const sourceIds = new Set();
  for (const row of [...sourceRows].sort((a, b) => a.id - b.id)) {
    sourceIds.add(row.id);
    const doc = byId.get(row.id);
    if (!doc) { missing.push(row.id); continue; }
    const want = expectedDoc(row);
    for (const field of FIELDS) {
      const actual = doc[field] === undefined ? null : doc[field];
      if (actual !== want[field]) changed.push({ id: row.id, field, expected: want[field], actual });
    }
  }
  for (const d of targetDocs) if (!sourceIds.has(d.legacyId)) extra.push(d.legacyId);
  extra.sort((a, b) => a - b);
  return { missing, extra, changed };
}

module.exports = { reconcile };
`;

const RECONCILE_STARTER_PY = `"""Reconciles legacy patient rows (PostgreSQL) against migrated patient documents (MongoDB).

source_rows: [{"id", "full_name", "birth_date", "email"}]
target_docs: [{"_id", "legacyId", "firstName", "lastName", "birthDate", "email"}]
returns:     {"missing": [ids], "extra": [legacy_ids], "changed": [{"id", "field", "expected", "actual"}]}
"""
FIELDS = ["firstName", "lastName", "birthDate", "email"]


def expected_doc(row):
    """What the migrated document SHOULD contain for one source row."""
    # TODO 1: split full_name (trim, collapse spaces): first word = firstName, the rest = lastName ("" if none)
    # TODO 2: birthDate = birth_date unchanged; email stripped and lower-cased (None stays None)
    return {}


def reconcile(source_rows, target_docs):
    missing, extra, changed = [], [], []
    # TODO 3: index the target documents by legacyId (a dict is handy)
    # TODO 4: walk the source rows sorted by id: missing, or compare FIELDS in order
    #         (a field absent from the document counts as None)
    # TODO 5: target legacyIds that have no source row are extra (sorted ascending)
    return {"missing": missing, "extra": extra, "changed": changed}
`;

const RECONCILE_SOLUTION_PY = `"""Reconciles legacy patient rows (PostgreSQL) against migrated patient documents (MongoDB).

source_rows: [{"id", "full_name", "birth_date", "email"}]
target_docs: [{"_id", "legacyId", "firstName", "lastName", "birthDate", "email"}]
returns:     {"missing": [ids], "extra": [legacy_ids], "changed": [{"id", "field", "expected", "actual"}]}
"""
FIELDS = ["firstName", "lastName", "birthDate", "email"]


def expected_doc(row):
    """What the migrated document SHOULD contain for one source row."""
    words = (row.get("full_name") or "").split()
    email = row.get("email")
    return {
        "firstName": words[0] if words else "",
        "lastName": " ".join(words[1:]),
        "birthDate": row.get("birth_date"),
        "email": None if email is None else email.strip().lower(),
    }


def reconcile(source_rows, target_docs):
    missing, extra, changed = [], [], []
    by_id = {d["legacyId"]: d for d in target_docs}
    source_ids = set()
    for row in sorted(source_rows, key=lambda r: r["id"]):
        source_ids.add(row["id"])
        doc = by_id.get(row["id"])
        if doc is None:
            missing.append(row["id"])
            continue
        want = expected_doc(row)
        for field in FIELDS:
            actual = doc.get(field)
            if actual != want[field]:
                changed.append({"id": row["id"], "field": field, "expected": want[field], "actual": actual})
    extra = sorted(d["legacyId"] for d in target_docs if d["legacyId"] not in source_ids)
    return {"missing": missing, "extra": extra, "changed": changed}
`;

// ------------------------------------------------------------------ mongo step code
const SOURCE_COUNTS = "const source = { 'D-1': 5, 'D-2': 4, 'D-3': 3, 'D-4': 2, 'D-5': 4 };";
const SOURCE_STARTS = `const sourceStarts = {
  5001: '2026-01-12 09:00', 5002: '2026-02-03 14:30', 5003: '2026-01-13 10:15', 5004: '2026-01-14 11:00',
  5005: '2026-01-15 08:45', 5006: '2026-01-19 16:00', 5007: '2026-01-20 09:30', 5008: '2026-01-21 13:00',
  5009: '2026-01-22 10:00', 5010: '2026-02-05 11:30', 5011: '2026-01-23 15:45', 5012: '2026-01-26 09:15',
  5013: '2026-02-09 09:15', 5014: '2026-01-27 12:00', 5015: '2026-01-28 10:30', 5016: '2026-01-29 14:00',
  5017: '2026-02-10 08:00', 5018: '2026-02-11 17:30',
};`;

module.exports = {
  id: 'clinic-data',
  type: 'project',
  kindLabel: 'Data & backend',
  level: 'Advanced',
  title: 'CareClinic',
  logo: 'icon:database',
  color: '#0EA5E9',
  langs: ['quiz', 'sql', 'mongodb', 'javascript', 'python'],
  blurb: 'Prove that a patient-record migration from PostgreSQL to MongoDB is correct, complete and safe.',
  about: `CareClinic is moving ten years of patient records from a legacy **PostgreSQL** system to a new
**MongoDB** document store behind a new backend. You are the QA engineer who has to prove the migration
is **correct** (values transformed by the agreed rules), **complete** (nothing lost, nothing invented)
and **safe** (health data: no personal identifiers leak).

You will:
- read both data models and write the migration test plan: reconciliation, data quality, transformation
  rules, batch performance, rollback, risks and entry/exit criteria
- turn data-quality and mapping rules into test cases
- query the legacy database with SQL and the migrated documents with the MongoDB driver to find planted
  defects: duplicates, orphans, impossible dates, a missing patient, a time-zone shift, an unmasked id
  and counts that do not reconcile
- write a reusable reconciliation function in JavaScript and Python
- report data defects without leaking patient data, and give a go / no-go recommendation

All people, ids and drugs in this project are fictional.`,
  product: {
    name: 'CareClinic',
    tagline: 'Patient records migration: legacy PostgreSQL to MongoDB',
    platform: 'Backend data migration (PostgreSQL source, MongoDB target)',
    description: `CareClinic is a group of outpatient clinics. Its **legacy system** keeps patients, doctors,
appointments and prescriptions in PostgreSQL tables, with no foreign keys and appointment times stored
in clinic local time. The **new backend** serves the mobile app and the reception desk from MongoDB:
one **patient document** per patient, with its **appointments embedded**.

A nightly **migration batch** extracts the legacy rows, transforms them (name splitting, time-zone
conversion to UTC, masking of national ids) and loads the documents. Go-live is a Saturday-night
cutover inside a 4-hour maintenance window; until sign-off the legacy system stays read-only as the
rollback path.`,
    features: [
      'One patient document per legacy patient, keyed by legacyId',
      'Appointments embedded in the patient document, times stored in UTC',
      'National ids masked in the new store (five asterisks + last 4 characters)',
      'Names split into firstName and lastName; e-mails normalised to lower case',
      'Batch migration inside a 4-hour maintenance window, legacy kept read-only for rollback',
    ],
    userStories: [
      {
        as: 'receptionist', want: 'to find every existing patient and their upcoming appointments in the new system', so: 'no patient is turned away or double-booked after go-live',
        acceptance: ['Every legacy patient exists exactly once in the new store', 'Every appointment keeps its doctor, status and correct time'],
      },
      {
        as: 'data protection officer', want: 'national ids to be masked in the new store', so: 'a leak of the new database does not expose identity numbers',
        acceptance: ['No document contains a full national id', 'Bug reports and test evidence contain no real patient data'],
      },
      {
        as: 'clinic manager', want: 'a clear go / no-go based on evidence', so: 'we do not switch off the legacy system while data is missing or wrong',
        acceptance: ['Counts, keys and fields are reconciled source vs target', 'Every difference is explained or fixed before sign-off'],
      },
    ],
  },
  data: { tables: ['patients', 'doctors', 'appointments', 'prescriptions'], collections: ['patients', 'doctors'] },
  docs: DOCS,
  concepts: [
    { id: 'plan', title: 'Test planning', blurb: 'Data models, migration test strategy, risks and entry/exit criteria.' },
    { id: 'design', title: 'Test design', blurb: 'Data-quality rules and mapping rules as test cases.' },
    { id: 'execute', title: 'Test execution', blurb: 'SQL on the source, MongoDB on the target, a reconciliation tool.' },
    { id: 'report', title: 'Reporting', blurb: 'Data-defect bug reports and the migration sign-off.' },
  ],
  exercises: [
    // ================================================================ PLAN
    quizStep('plan', 'medium', {
      id: 'plan-reading',
      title: 'Reading the Migration Documents',
      blurb: 'Read the mapping spec and data models like a tester: rules, plain sentences, questions, tests.',
      instructions: `# Reading the Migration Documents

A migration tester works from documents: the **data dictionary** of the old system, the **schema** of the
new one and, above all, the **mapping specification** that says how every value travels. Open the
**Documents** tab of this project: you will read these documents again before each execution step.

Read every document with the same four-step method:

| Step | What you do | Example on mapping rule M-08 |
|---|---|---|
| 1. Skim | mark actors, "shall/must", numbers, conditions and outcomes | actor: batch; "shall be converted"; to UTC; "clinic time zone (CET)" |
| 2. Restate | rewrite each rule as "When ..., the system must ..." | When an appointment is migrated, the system must store its time in UTC. |
| 3. Question | list what is ambiguous or missing and whom to ask | Does CET mean fixed UTC+1, or Central European time with summer time (UTC+2)? Ask the analyst. |
| 4. Test ideas | derive checks with concrete expected values | winter 09:00 local becomes 08:00Z; summer 10:00 local becomes 08:00Z |

**The two data models.** In the source, data is split across tables joined by ids (an appointment row points
to a patient with \`patient_id\` and to a doctor with \`doctor_id\`). In the target, data read together is stored
together: the appointments are **embedded** in the patient document.

${SOURCE_SCHEMA}

${TARGET_SHAPE}

**Scope of this wave:** patients, doctors and appointments move now. **Prescriptions move in wave 2**,
but their data quality is checked now so bad rows can be fixed before they are migrated.

## Your task
Apply the reading method to excerpts of the mapping specification, the data dictionary and the target schema.`,
      hints: [
        'Restate the rule with its condition first ("When ...") and the obligation second ("the system must ..."), without adding anything the text does not say.',
        'An ambiguity is a word two careful readers could understand differently. Compare the documents with each other, too.',
        'Only rules written in the mapping specification are intended behaviour. Anything else the batch does is a candidate defect.',
      ],
      questions: [
        {
          q: 'Which plain sentence restates M-02 correctly?',
          docTitle: 'Mapping specification v1.4, section 3',
          doc: MAP_M02,
          options: [
            'When a name is migrated, the system must split it at the last space and capitalise both parts.',
            'When a name is migrated, the system must trim it and collapse spaces, then use the first word as first name and all remaining words as last name, keeping the case as typed.',
            'When a name has more than two words, the system must reject the patient.',
            'When a name is migrated, the system must copy full_name unchanged into lastName.',
          ],
          answer: 1,
          why: 'Every element of the rule is there (trim, collapse, first word, the rest, case kept) and nothing is added. "Ines Van Testen" becomes Ines / Van Testen.',
          hint: 'Check each option against every clause of the rule, including the last sentence.',
        },
        {
          q: 'What is ambiguous in M-08, and what do you ask the analyst?',
          docTitle: 'Mapping specification v1.4, section 4',
          doc: `${MAP_M08}\n\n*Data dictionary, known limitation 3:* Times are stored as local wall-clock time. The clinic observes Central European Time with summer time.`,
          options: [
            'Nothing: CET is always UTC+1',
            '"CET" could mean a fixed UTC+1 or Central European time with summer time (UTC+2 from late March to late October). Which one shall the batch apply to summer appointments?',
            'Whether ISO-8601 strings are allowed in MongoDB',
            'Whether appointments need a time at all',
          ],
          answer: 1,
          why: 'The two documents disagree on the surface: CET alone suggests a fixed offset, while the clinic observes summer time. If the batch always subtracts one hour, every summer appointment will be one hour wrong.',
          hint: 'Compare the abbreviation in the rule with what the data dictionary says about summer.',
        },
        {
          q: 'Which test idea does M-06 lead to directly?',
          docTitle: 'Mapping specification v1.4, section 4',
          doc: MAP_M06,
          options: [
            'Check that cancelled appointments are removed',
            'Count appointments per doctor (and per status) in source and target, including cancelled ones: the counts must be equal',
            'Check that the appointment status is translated into French',
            'Check the response time of the appointments API',
          ],
          answer: 1,
          why: '"Every appointment row, whatever its status" is a completeness rule: counts by doctor and by status prove it. A batch that silently drops cancelled appointments breaks it.',
        },
        {
          q: 'According to the target schema, which field matches a document to its source row, and where are appointments stored?',
          docTitle: 'Patient document schema v1.0 (extract)',
          doc: '```json\n{\n  "_id":      { "type": "string", "pattern": "^P-[0-9]+$" },\n  "legacyId": { "type": "int", "unique": true, "description": "patients.id in the legacy system" },\n  "appointments": { "type": "array", "items": { "legacyId": { "type": "int" }, "doctorId": { "type": "string" } } }\n}\n```',
          options: [
            '`email`; appointments live in their own collection',
            '`legacyId`; appointments are an array embedded in the patient document',
            '`firstName` + `lastName`; appointments live in the doctors collection',
            '`_id`; appointments are not migrated',
          ],
          answer: 1,
          why: '`legacyId` copies the source primary key and is unique. Names and e-mails repeat or are transformed, so they make poor keys. Appointments are embedded.',
        },
        {
          q: 'What is missing from the mapping specification? (select all that apply)',
          docTitle: 'Mapping specification v1.4, sections 2 to 4 (summary)',
          doc: `${MAP_M01}\n\n${MAP_M06}\n\n${MAP_M07}\n\n*Data dictionary:* doctors who leave the clinic are deleted (hard delete); doctor_id is not enforced.`,
          options: [
            'What happens to an appointment whose doctor no longer exists',
            'What happens to two legacy rows that are the same person (duplicates)',
            'How the legacy id is mapped',
            'Whether every appointment status migrates',
          ],
          answer: [0, 1],
          why: 'The data dictionary admits orphans and duplicates exist, but the spec gives no rule for them: questions for the data owner. Legacy id and statuses are covered by M-01 and M-06.',
          hint: 'Look for situations the data dictionary says can happen but no M-rule handles.',
        },
      ],
      artifact: {
        section: 'Scope',
        md: `**In scope (wave 1):** migration of \`patients\`, \`doctors\` and \`appointments\` from legacy PostgreSQL to the MongoDB
collections \`patients\` (appointments embedded) and \`doctors\`, verified against the mapping specification.

**Also in scope:** data-quality checks on the source, including \`prescriptions\` (migrated in wave 2).

**Out of scope:** the new backend's API and UI behaviour, prescriptions load (wave 2), reporting and billing data.

**Reconciliation key:** \`patients.id\` = \`legacyId\`; \`appointments.id\` = \`appointments.legacyId\`.

**Open questions (from reading the documents):**
1. M-08: does "CET" mean fixed UTC+1 or Central European time with summer time? (analyst)
2. Appointments of deleted doctors: migrate, reassign or exclude? (data owner)
3. Duplicate registrations of the same patient: merge before migration? (data owner)`,
      },
    }),
    quizStep('plan', 'medium', {
      id: 'plan-strategy',
      title: 'Migration Test Strategy',
      blurb: 'Reconciliation, data quality, transformation rules, batch performance and rollback.',
      instructions: `# Migration Test Strategy

A migration is "done" when the data is **correct, complete and safe**, and when you can **undo it**.
No single check proves that, so a migration test strategy combines several layers:

| Layer | Question it answers | Example check at CareClinic |
|---|---|---|
| Reconciliation: counts | Did the same number of records arrive? | 12 patients in source, 12 documents in target |
| Reconciliation: keys | Did exactly the same records arrive? | every source id found once as legacyId, no extra legacyIds |
| Reconciliation: fields | Are the values right? | firstName, lastName, birthDate, email equal the mapped source values |
| Data quality (source) | Is the source clean enough to migrate? | no duplicates, no orphans, no impossible dates |
| Transformation rules | Was every mapping rule applied? | times converted to UTC, national ids masked |
| Batch performance | Does it fit in the window? | full-volume rehearsal finishes in under 4 hours |
| Rollback | Can we go back safely? | rehearsed switch-back to the read-only legacy system |

Two traps worth remembering:
- **Counts are necessary but not sufficient.** One missing record plus one unexpected extra record
  gives the same total. Always reconcile **keys**, then **fields**.
- **Aggregates hide detail, so reconcile by group too.** "18 appointments in total" can match while
  one doctor has one too few and another one too many. Counting **per doctor** localises the problem.

Performance and rollback are tested in a **rehearsal**: the full batch on a full-size, masked copy of the
data, timed end to end, followed by a practised switch-back.

## Your task
Answer the strategy questions.`,
      hints: [
        'Ask yourself for each check: could the data still be wrong if this check passes?',
        'A performance result is only meaningful at production volume.',
        'Rollback is a procedure: it has to be practised, and it must not destroy the source.',
      ],
      questions: [
        {
          q: 'The source has 12 patients and the target has 12 patient documents, so R-1 passes. What does this prove?',
          docTitle: 'Cut-over runbook v0.9, reconciliation criteria',
          doc: RUNBOOK_RECON,
          options: ['The migration is complete', 'Nothing yet about completeness: a missing record and an extra record would also give 12; compare the keys', 'That every field is correct', 'That there are no duplicates'],
          answer: 1,
          why: 'Counts are the first, cheapest check. Only a key comparison (missing / extra) proves that the same records arrived.',
        },
        {
          q: 'The batch must finish inside the 4-hour Saturday maintenance window. How do you test that?',
          options: ['Time it on the 12 test records and multiply', 'Run a full-volume rehearsal on a masked copy of production and time it end to end', 'Skip it: performance is not a QA concern', 'Measure it on go-live night'],
          answer: 1,
          why: 'Batch time rarely grows linearly (indexes, memory, network). Only a full-size rehearsal gives evidence, and measuring on go-live night is too late.',
        },
        {
          q: 'What should be proven about rollback before go-live? (select all that apply)',
          options: ['The clinic can switch back to the legacy system within the agreed time', 'Changes made in the new system during the cutover are not lost (they are replayed or frozen)', 'The rollback procedure was rehearsed at least once', 'Rollback works by deleting the legacy database'],
          answer: [0, 1, 2],
          why: 'The legacy system is the rollback path, so it must stay intact (read-only), and the switch-back must be timed and practised.',
          hint: 'What would you need to go back to?',
        },
        {
          q: 'Where do you run the data-quality checks first?',
          options: ['Only on the target, after go-live', 'On the source, before the migration, so dirty data is fixed or gets an agreed rule', 'Nowhere: the migration cleans data automatically', 'Only on a sample of 1 percent'],
          answer: 1,
          why: 'A migration copies dirty data faithfully unless someone decides what to do with it. Finding it early leaves time to fix it.',
        },
      ],
      artifact: {
        section: 'Approach',
        md: `| Layer | How it is tested |
|---|---|
| Reconciliation | counts, then keys (missing / extra), then field values, overall and per doctor |
| Data quality | SQL rule queries on the source: mandatory fields, duplicates, orphans, date ranges |
| Transformation rules | MongoDB queries and a reconciliation script against the mapping specification |
| Batch performance | full-volume rehearsal on masked data, must finish in under 4 hours |
| Rollback | rehearsed switch-back to the read-only legacy system |

All checks are automated queries or scripts so they can be re-run after every rehearsal.`,
      },
    }),
    quizStep('plan', 'medium', {
      id: 'plan-risks',
      title: 'Risks, Entry and Exit Criteria',
      blurb: 'Data loss, PII exposure, time zones, duplicates, and when testing starts and ends.',
      instructions: `# Risks, Entry and Exit Criteria

Testing time is limited, so you spend it where the **risk** is highest. For a health-data migration:

| Risk | Impact | How we test it |
|---|---|---|
| Data loss (a patient or appointment does not arrive) | patient not found, missed treatment | key reconciliation, counts per doctor |
| PII exposure (national id copied in clear) | legal breach, loss of trust | scan every document for unmasked ids |
| Time zones (local time stored as UTC) | patient arrives an hour early or late | compare converted source times with target times |
| Daylight saving time | summer appointments shift by a different offset | include winter and summer dates in test data |
| Duplicates (same person registered twice) | split medical history | normalised duplicate check on the source |

**Time-zone example:** the clinic is UTC+1 in winter and UTC+2 in summer. A winter appointment at
\`2026-01-19 16:00\` local is \`2026-01-19T15:00:00Z\`; a summer appointment at \`2026-07-10 10:00\` local is
\`2026-07-10T08:00:00Z\`.

**Privacy in testing:** test environments get **synthetic or masked data**, never a copy of real patients.
Bug reports reference **ids**, never names or identity numbers.

**Entry criteria** say when testing can start (mapping spec signed off, source snapshot frozen and
counted, test environment with masked data). **Exit criteria** say when you can sign off, and they must be
**measurable**, for example "every source key found exactly once in the target".

## Your task
Answer the risk and criteria questions.`,
      hints: [
        'Add the offset that is valid on that date: winter +1, summer +2. To go from local to UTC you subtract it.',
        'Entry criteria are preconditions; "all defects fixed" is something you can only know at the end.',
        'A good exit criterion can be checked by a query and answered with yes or no.',
      ],
      questions: [
        {
          q: 'The test team needs data for the rehearsal. Which option does the policy allow without further approval?',
          docTitle: 'Health-data protection policy v2.1, section 5',
          doc: `${PRIVACY_51}\n\n**5.3** Non-production environments (development, test, rehearsal) shall not contain real patient data. Masked production copies require written approval of the Data Protection Officer (DPO).`,
          options: ['A full copy of production patient data', 'Production data with names removed but national ids kept', 'Synthetic data that keeps the shape and edge cases of production', 'Real data, as long as only testers can see it'],
          answer: 2,
          why: 'Rule 5.3 bans real patient data outside production; a masked copy would need DPO approval. Synthetic data with realistic edge cases (long names, summer dates, duplicates) is the safe default.',
        },
        {
          q: 'A summer appointment is stored as `2026-07-10 10:00` clinic local time (UTC+2 in summer). What should the target `startsAt` be?',
          options: ['2026-07-10T10:00:00Z', '2026-07-10T09:00:00Z', '2026-07-10T08:00:00Z', '2026-07-10T12:00:00Z'],
          answer: 2,
          why: 'Local time minus the offset that applies on that date: 10:00 minus 2 hours = 08:00 UTC. A batch that always subtracts 1 hour would be wrong all summer.',
          hint: 'UTC = local time minus the offset valid on that day.',
        },
        {
          q: 'Which are entry criteria for migration testing? (select all that apply)',
          options: ['The mapping specification is signed off', 'The source snapshot is frozen and its counts recorded', 'A test environment with masked data is ready', 'All defects are fixed'],
          answer: [0, 1, 2],
          why: 'Entry criteria are preconditions for meaningful testing. "All defects fixed" belongs to the exit criteria.',
        },
        {
          q: 'Which exit criterion is measurable?',
          options: ['The migration looks good', 'Every source patient id is found exactly once in the target, zero documents contain an unmasked national id, and no Critical defect is open', 'The developers are confident', 'Most of the data arrived'],
          answer: 1,
          why: 'Each part can be checked with a query and gives a clear yes or no.',
        },
      ],
      artifact: {
        section: 'Risks and criteria',
        md: `**Top risks:** data loss, PII exposure (national ids), time-zone and DST shifts, duplicate patients, orphan references.

**Entry criteria:** mapping specification signed off; source snapshot frozen with recorded counts; test environment loaded with masked data.

**Exit criteria:**
- every source patient and appointment id found exactly once in the target, no extra records
- per-doctor appointment counts match the source, or every difference is explained and accepted
- zero documents with an unmasked national id
- all transformation rules verified; no open Critical or Major data defect without an agreed decision
- full-volume rehearsal under 4 hours and rollback rehearsed`,
      },
    }),

    // ================================================================ DESIGN
    quizStep('design', 'medium', {
      id: 'design-quality',
      title: 'Data-Quality Rules as Test Cases',
      blurb: 'Mandatory fields, uniqueness, referential integrity and date ranges.',
      instructions: `# Data-Quality Rules as Test Cases

A **data-quality rule** is a statement that must be true for every row. Written as a test case, it
becomes a query that lists the rows **breaking** the rule; the expected result is **zero rows**.

| Dimension | Rule at CareClinic | Breaks the rule |
|---|---|---|
| Completeness | a patient has a name, a birth date and a national id | \`birth_date IS NULL\` |
| Uniqueness | one record per real person | \`'Alice Testwell'\` and \`'alice  testwell '\` born the same day |
| Referential integrity | every appointment points to an existing doctor | \`doctor_id = 4\` but doctor 4 was deleted |
| Consistency | a prescription does not end before it starts | start \`2026-01-14\`, end \`2026-01-04\` |
| Validity | values have the right format | an e-mail without \`@\` |

Two details make these rules reliable:
- **Normalise before comparing.** Duplicates rarely match exactly: compare
  \`lower(trim(name))\` with repeated spaces collapsed.
- **NULL is not a violation by itself.** A prescription with \`end_date IS NULL\` is ongoing; comparing
  \`NULL < start_date\` gives "unknown", so a correctly written rule does not report it.

A test case records the **rule**, the **query**, the **expected result** (0 rows) and the **priority**.

**Read the source documents first.** Open the *Data dictionary* and the *Data-quality rules* on the
Documents tab and use the reading method: the data dictionary tells you **what can go wrong** (no foreign
keys, hard-deleted doctors, re-registration possible), the DQ rules tell you **what must be true**. Each
DQ rule restated ("When two patients share a birth date and their names match after ignoring case and
spaces, they are duplicates") becomes one test case.

## Your task
Decide which rule catches which problem. Your answers add the data-quality test cases to the board.`,
      hints: [
        'Duplicates entered by humans differ in case and spacing, not in meaning.',
        'A reference to a row that no longer exists is an orphan.',
        'Same-day start and end is allowed; only an end strictly before the start is wrong.',
      ],
      questions: [
        {
          q: 'The legacy table has `\'Alice Testwell\'` and `\'alice  testwell \'` with the same birth date. Which comparison implements DQ-02?',
          docTitle: 'Data-quality rules for migration wave 1',
          doc: DQ_RULES,
          options: ['`full_name = full_name` (exact match)', 'Lower-case, trim and collapse repeated spaces, then compare name and birth date', 'Compare e-mails only', 'Compare the ids'],
          answer: 1,
          why: 'Normalising case and whitespace turns both into `alice testwell`; adding the birth date avoids matching two different people with the same name.',
        },
        {
          q: 'Appointment 5009 has `doctor_id = 4`, and no doctor 4 exists. Which dimension is broken?',
          options: ['Completeness', 'Uniqueness', 'Referential integrity', 'Validity'],
          answer: 2,
          why: 'The row references a parent that does not exist: an orphan. The legacy schema has no foreign keys to prevent it.',
        },
        {
          q: 'Which prescriptions break DQ-04? (select all that apply)',
          docTitle: 'Data-quality rules, DQ-04',
          doc: '**DQ-04** A prescription\'s end_date, when present, shall be on or after its start_date. Severity: Medium. Expected: 0 violations.',
          options: ['start 2026-01-14, end 2026-01-04', 'start 2026-01-15, end 2026-01-15', 'start 2026-01-23, end NULL', 'start 2026-01-26, end 2025-01-31'],
          answer: [0, 3],
          why: 'Same day is a valid one-day prescription and NULL means ongoing. Only ends strictly before the start are wrong.',
          hint: 'Check the boundary (same day) and the NULL case separately.',
        },
        {
          q: 'What is the expected result of a data-quality test case query?',
          options: ['The number of rows in the table', 'Zero rows: every returned row is a violation', 'Exactly one row', 'Any result, as long as the query runs'],
          answer: 1,
          why: 'The query lists violations, so a passing test returns nothing, and a failing one gives you the evidence (the ids) for the bug report.',
        },
      ],
      artifact: {
        testCases: [
          { id: 'TC-01', title: 'Every patient has a name, a birth date and a national id', priority: 'High', type: 'Data quality' },
          { id: 'TC-02', title: 'No duplicate patients after normalising name case and spaces (same birth date)', priority: 'High', type: 'Data quality' },
          { id: 'TC-03', title: 'Every appointment references an existing doctor', priority: 'High', type: 'Referential integrity' },
          { id: 'TC-04', title: 'No prescription ends before it starts', priority: 'Medium', type: 'Data quality' },
        ],
      },
    }),
    quizStep('design', 'medium', {
      id: 'design-mapping',
      title: 'Mapping Rules as Test Cases',
      blurb: 'Name splitting, time-zone conversion, masking and reconciliation keys.',
      instructions: `# Mapping Rules as Test Cases

The **mapping specification** says how each source value becomes a target value. Every row of it is a
test case: take a source value, apply the rule by hand, and compare with what the batch produced.

${MAPPING}

Worked examples (these are your expected results):

| Source value | Rule | Expected target value |
|---|---|---|
| \`'  Ines   Van Testen '\` | trim, collapse spaces, split on first word | firstName \`'Ines'\`, lastName \`'Van Testen'\` |
| \`'Mononym'\` | only one word | firstName \`'Mononym'\`, lastName \`''\` |
| \`2026-01-12 09:00\` (local, UTC+1) | minus 1 hour, UTC | \`'2026-01-12T08:00:00.000Z'\` |
| \`'NID-TEST-1004'\` | five asterisks + last 4 characters | \`'*****1004'\` |
| \`' Ada@Example.TEST '\` | trim, lower-case | \`'ada@example.test'\` |

Mapping bugs hide in **edge cases**: multi-word last names, extra spaces, single names, summer dates,
NULL values. Design your test data to contain them on purpose.

Besides field rules, two **reconciliation** test cases protect completeness: every source key arrives
exactly once, and the appointment counts per doctor match.

**Read the source documents first.** The table above is a summary; the questions quote the real
*Mapping specification* and *Patient document schema* (both on the Documents tab). Restate each rule,
then compute the expected value by hand: that value is your test case's expected result.

## Your task
Apply the rules by hand. Your answers add the mapping test cases to the board.`,
      hints: [
        'Split on whitespace after trimming; everything after the first word belongs to the last name.',
        'Clinic local time in January is UTC+1: subtract one hour.',
        'The masked id keeps only the last four characters of the original.',
      ],
      questions: [
        {
          q: 'Source `full_name` is `\'  Ines   Van Testen \'`. What must the target contain?',
          docTitle: 'Mapping specification v1.4, M-02',
          doc: MAP_M02,
          options: ['firstName `\'Ines\'`, lastName `\'Van Testen\'`', 'firstName `\'Ines Van\'`, lastName `\'Testen\'`', 'firstName `\'  Ines\'`, lastName `\'Van Testen \'`', 'firstName `\'ines\'`, lastName `\'van testen\'`'],
          answer: 0,
          why: 'Trim, collapse the spaces, first word is the first name and the rest is the last name. Case is kept as entered.',
        },
        {
          q: 'Appointment 5006 is at `2026-01-19 16:00` clinic local time (January: UTC+1 under either reading of "CET"). What must `startsAt` be?',
          docTitle: 'Mapping specification v1.4, M-08',
          doc: MAP_M08,
          options: ['2026-01-19T16:00:00.000Z', '2026-01-19T15:00:00.000Z', '2026-01-19T17:00:00.000Z', '2026-01-19T14:00:00.000Z'],
          answer: 1,
          why: '16:00 at UTC+1 is 15:00 UTC. Storing 16:00Z would show the patient an appointment one hour late.',
          hint: 'UTC = local time minus the offset.',
        },
        {
          q: 'Source `national_id` is `\'NID-TEST-1005\'`. What must the target `nationalId` be?',
          docTitle: 'Mapping specification v1.4, M-04, and privacy policy 5.1',
          doc: `${MAP_M04}\n\n${PRIVACY_51}`,
          options: ['`\'NID-TEST-1005\'`', '`\'*****1005\'`', '`\'NID-TEST-****\'`', 'The field must not exist'],
          answer: 1,
          why: 'The spec keeps only the last 4 characters behind five asterisks, enough for the receptionist to confirm identity, useless to an attacker.',
        },
        {
          q: 'Why put rows like `\'Mononym\'`, extra spaces and summer dates in the test data on purpose?',
          options: ['To make the data look realistic', 'Because mapping bugs hide in edge cases that typical rows never exercise', 'To slow the batch down', 'They are not needed'],
          answer: 1,
          why: 'A batch that splits on the first space or always subtracts 1 hour passes on typical rows and fails only on edge cases.',
        },
      ],
      artifact: {
        testCases: [
          { id: 'TC-05', title: 'Every source patient is in the target exactly once (legacy id), no extra documents', priority: 'High', type: 'Reconciliation' },
          { id: 'TC-06', title: 'Appointment counts per doctor match the source', priority: 'High', type: 'Reconciliation' },
          { id: 'TC-07', title: 'National id is masked (five asterisks + last 4 characters) in every document', priority: 'High', type: 'Privacy' },
          { id: 'TC-08', title: 'Appointment times are converted from clinic local time to UTC', priority: 'High', type: 'Transformation' },
          { id: 'TC-09', title: 'Names split and patient fields equal the mapped source values', priority: 'Medium', type: 'Transformation' },
        ],
      },
    }),

    // ================================================================ EXECUTE
    sqlStep({
      id: 'src-duplicates',
      title: 'Duplicate Patients in the Source',
      blurb: 'Normalise names with SQL and find the same person registered twice.',
      instructions: `# Duplicate Patients in the Source

Time to run **TC-02** on the legacy database. Reception staff sometimes register a returning patient
again, typing the name differently. The migration would turn each copy into its own document, splitting
the patient's history in two.

To find them, **normalise** the name before grouping:

| Function | What it does | Example |
|---|---|---|
| \`trim(x)\` | removes leading and trailing spaces | \`' ada '\` becomes \`'ada'\` |
| \`regexp_replace(x, ' +', ' ', 'g')\` | collapses runs of spaces into one | \`'ada   lee'\` becomes \`'ada lee'\` |
| \`lower(x)\` | lower-cases | \`'ADA'\` becomes \`'ada'\` |
| \`string_agg(id::text, ', ' ORDER BY id)\` | joins the ids of a group | \`'1001, 1011'\` |

Then \`GROUP BY\` the normalised name **and** the birth date, and keep groups with \`HAVING count(*) > 1\`.

**From the documents.** Re-read rule DQ-02 (Documents tab, *Data-quality rules*) before you write SQL:

> **DQ-02** A patient shall be registered only once. Two rows with the same birth_date and the same full_name, ignoring letter case and extra spaces, are duplicates.

Restated: *When two patient rows have the same birth date and the same name once case and extra spaces are
ignored, they are duplicates and must be reported.* Every word maps to SQL: "ignoring letter case" is
\`lower()\`, "extra spaces" is \`trim()\` plus collapsing, "same birth_date" goes into the GROUP BY.

## Your task
Return one row per duplicate group with three columns: the **normalised name**, the **birth_date** and
the **patient ids** joined as \`'1001, 1011'\` (ascending, comma and space). Sort by the normalised name.`,
      hints: [
        "Normalise with `lower(regexp_replace(trim(full_name), ' +', ' ', 'g'))`.",
        'You can `GROUP BY 1, 2` to group by the first two selected columns.',
        "`SELECT lower(regexp_replace(trim(full_name), ' +', ' ', 'g')) AS normalized_name, birth_date, string_agg(id::text, ', ' ORDER BY id) AS patient_ids FROM patients GROUP BY 1, 2 HAVING count(*) > 1 ORDER BY 1;`",
      ],
      starter: { sql: '-- Group patients by normalised name and birth date; keep groups with more than one row.\nSELECT full_name, birth_date\nFROM patients\nORDER BY full_name;\n' },
      ordered: true,
      solution: `SELECT lower(regexp_replace(trim(full_name), ' +', ' ', 'g')) AS normalized_name,
       birth_date,
       string_agg(id::text, ', ' ORDER BY id) AS patient_ids
FROM patients
GROUP BY 1, 2
HAVING count(*) > 1
ORDER BY 1;`,
      artifact: {
        results: [{ id: 'TC-02', status: 'fail', bug: 'BUG-1' }],
        bugs: [{
          id: 'BUG-1', title: 'Duplicate patient records that differ only by letter case or spaces', severity: 'Major', priority: 'High',
          steps: 'Run the TC-02 query on the frozen source snapshot: group patients by lower-cased, trimmed, space-collapsed name and birth date, keep groups with more than one row.',
          expected: '0 duplicate groups: one record per patient.',
          actual: '2 duplicate groups (4 of 12 patient rows): legacy ids 1001 and 1011, 1003 and 1012. Each pair would become two patient documents with a split history.',
        }],
      },
    }),
    sqlStep({
      id: 'src-integrity',
      title: 'Orphans and Impossible Dates',
      blurb: 'One query that runs three data-quality rules with UNION ALL.',
      instructions: `# Orphans and Impossible Dates

Professional data-quality suites often run **many rules in one query** and return one row per
violation: the rule name and the offending record id. \`UNION ALL\` stacks the results of several
\`SELECT\`s with the same columns:

\`\`\`sql
SELECT 'rule_a' AS rule, id AS record_id FROM t WHERE ...
UNION ALL
SELECT 'rule_b', id FROM u WHERE ...
\`\`\`

Rules to run now:

| Rule name | Test case | Violation |
|---|---|---|
| \`missing_mandatory\` | TC-01 | a patient whose full_name is NULL or blank, or whose birth_date or national_id is NULL |
| \`orphan_appointment\` | TC-03 | an appointment whose doctor_id has no row in doctors |
| \`prescription_dates\` | TC-04 | a prescription whose end_date is before its start_date |

For orphans, \`LEFT JOIN\` keeps every appointment and fills the doctor columns with NULL when there is no
match, so \`WHERE d.id IS NULL\` finds them. A rule that returns **no rows passes**.

**From the documents.** The *Data dictionary* explains why these violations can exist at all: "The schema has
no foreign keys. Deleting a doctor does not delete or reassign their appointments." Re-read DQ-01, DQ-03
and DQ-04 in the *Data-quality rules*: note the words "non-blank" (an empty name counts as missing) and
"when present" (a NULL end date is not a violation). Those small words are exactly where queries go wrong.

## Your task
Return two columns, **rule** and **record_id**, one row per violation of the three rules above.`,
      hints: [
        "Orphans: `SELECT 'orphan_appointment', a.id FROM appointments a LEFT JOIN doctors d ON d.id = a.doctor_id WHERE d.id IS NULL`.",
        "Dates: `SELECT 'prescription_dates', id FROM prescriptions WHERE end_date < start_date` (NULL end dates are ongoing and correctly ignored).",
        "Mandatory: `SELECT 'missing_mandatory', id FROM patients WHERE full_name IS NULL OR trim(full_name) = '' OR birth_date IS NULL OR national_id IS NULL`. Join the three with `UNION ALL`.",
      ],
      starter: { sql: "-- One SELECT per rule, stacked with UNION ALL. Columns: rule, record_id.\nSELECT 'orphan_appointment' AS rule, a.id AS record_id\nFROM appointments a\n-- join doctors and keep only appointments without a doctor\n;\n" },
      solution: `SELECT 'missing_mandatory' AS rule, id AS record_id
FROM patients
WHERE full_name IS NULL OR trim(full_name) = '' OR birth_date IS NULL OR national_id IS NULL
UNION ALL
SELECT 'orphan_appointment', a.id
FROM appointments a
LEFT JOIN doctors d ON d.id = a.doctor_id
WHERE d.id IS NULL
UNION ALL
SELECT 'prescription_dates', id
FROM prescriptions
WHERE end_date < start_date
ORDER BY rule, record_id;`,
      artifact: {
        results: [
          { id: 'TC-01', status: 'pass' },
          { id: 'TC-03', status: 'fail', bug: 'BUG-2' },
          { id: 'TC-04', status: 'fail', bug: 'BUG-3' },
        ],
        bugs: [
          {
            id: 'BUG-2', title: 'Appointments reference deleted doctor (legacy doctor id 4)', severity: 'Major', priority: 'High',
            steps: 'Run the TC-03 rule: appointments LEFT JOIN doctors, keep rows without a doctor.',
            expected: '0 orphan appointments.',
            actual: '2 of 18 appointments (5009, 5014) reference doctor_id 4, which no longer exists. The batch migrated 5014 with doctorId D-4, a dangling reference.',
          },
          {
            id: 'BUG-3', title: 'Prescriptions end before they start', severity: 'Major', priority: 'Medium',
            steps: 'Run the TC-04 rule: prescriptions WHERE end_date < start_date.',
            expected: '0 rows; same-day and ongoing (NULL) prescriptions are valid.',
            actual: '2 of 8 prescriptions (7003, 7007) end before they start, apparently mistyped day and year. Must be corrected before the wave 2 load.',
          },
        ],
      },
    }),
    mongoStep({
      id: 'tgt-completeness',
      title: 'Did Every Patient Arrive?',
      blurb: 'Counts match, but do the keys? Find missing and extra patients.',
      instructions: `# Did Every Patient Arrive?

Now switch to the **target**. **TC-05**: every source patient must be in MongoDB exactly once, and
nothing else may be there. The source snapshot has these 12 patient ids (recorded at entry):

\`1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012\`

The starter code returns \`countDocuments()\`. Run it: the answer is **12**, the same as the source.
Tempting to stop there. But a count cannot tell "the same 12" from "11 of them plus one stranger".

| Check | Source | Target | Conclusion |
|---|---|---|---|
| Count | 12 | 12 | looks fine |
| Keys | 1001 to 1012 | ? | must compare |

Compare the **keys**: missing = in the source but not in the target; extra = in the target but not in
the source. With small key lists, load the target \`legacyId\`s and compare them in JavaScript:

\`\`\`js
const docs = await db.collection('patients').find({}, { projection: { legacyId: 1 } }).toArray();
const targetIds = docs.map((d) => d.legacyId);
\`\`\`

**From the documents.** Two rules define this check:

> ${MAP_M01}

> **R-2** (runbook) Key reconciliation: source ids vs target legacyIds. Pass when 0 missing and 0 extra.

Restated: *When the load finishes, every source patient id must appear exactly once as a legacyId, and no
other legacyId may exist.* The runbook lists R-1 (counts) and R-2 (keys) separately for a reason.

## Your task
Return an object \`{ sourceCount, targetCount, missing, extra }\`: the two counts, the source ids missing
in the target and the target legacyIds missing in the source, both sorted ascending.`,
      hints: [
        '`sourceIds.filter((id) => !targetIds.includes(id))` gives the missing ids.',
        'Extra is the same comparison the other way round; sort it with `.sort((a, b) => a - b)`.',
        'Return `{ sourceCount: sourceIds.length, targetCount: docs.length, missing, extra }`.',
      ],
      starter: `// Patient ids of the frozen source snapshot.
const sourceIds = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012];

// Step 1 (run it): the counts match... but is that enough?
return db.collection('patients').countDocuments();
`,
      solution: `const sourceIds = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012];
const docs = await db.collection('patients').find({}, { projection: { legacyId: 1 } }).toArray();
const targetIds = docs.map((d) => d.legacyId);
return {
  sourceCount: sourceIds.length,
  targetCount: docs.length,
  missing: sourceIds.filter((id) => !targetIds.includes(id)).sort((a, b) => a - b),
  extra: targetIds.filter((id) => !sourceIds.includes(id)).sort((a, b) => a - b),
};`,
      artifact: {
        results: [{ id: 'TC-05', status: 'fail', bug: 'BUG-4' }],
        bugs: [
          {
            id: 'BUG-4', title: 'Patient legacy id 1008 missing after migration (with its 2 appointments)', severity: 'Critical', priority: 'High',
            steps: 'Compare the 12 source patient ids with the legacyId of every document in patients.',
            expected: 'All 12 source ids present exactly once.',
            actual: '1 of 12 patients missing: legacy id 1008, and with it appointments 5009 and 5010. The total count still shows 12 because of the extra record in BUG-5.',
          },
          {
            id: 'BUG-5', title: 'Rehearsal record legacy id 9001 left in the target', severity: 'Minor', priority: 'Medium',
            steps: 'Compare target legacyIds with the source ids.',
            expected: 'No target document without a source row.',
            actual: '1 extra document: P-9001 (legacyId 9001), a leftover of a rehearsal run. It masks BUG-4 in count-only checks.',
          },
        ],
      },
    }),
    mongoStep({
      id: 'tgt-doctor-counts',
      title: 'Reconcile Appointments per Doctor',
      blurb: 'An aggregation pipeline that counts embedded appointments per doctor and compares with the source.',
      instructions: `# Reconcile Appointments per Doctor

**TC-06**: the appointment counts per doctor must match. On the source you would run:

\`\`\`sql
SELECT 'D-' || doctor_id AS doctor, count(*) FROM appointments GROUP BY doctor_id ORDER BY doctor_id;
\`\`\`

which gives this baseline (already in the starter code):

| Doctor | Source appointments |
|---|---|
| D-1 | 5 |
| D-2 | 4 |
| D-3 | 3 |
| D-4 | 2 |
| D-5 | 4 |

In MongoDB the appointments are **embedded**, so you first **unwind** the array (one document per
appointment), then **group** by doctor:

\`\`\`js
db.collection('patients').aggregate([
  { $unwind: '$appointments' },
  { $group: { _id: '$appointments.doctorId', count: { $sum: 1 } } },
])
\`\`\`

Then compare the two sides doctor by doctor. Include doctors that appear on **either** side, and treat
a doctor absent on one side as 0. Per-group reconciliation tells you **where** the data went wrong,
which a single total never does.

**From the documents.** Two rules meet here:

> ${MAP_M06}

> **R-3** (runbook) Appointment counts per doctor, source vs target. Pass when equal for every doctor.

Restated: *When the load finishes, each doctor must have the same number of appointments as in the source,
cancelled ones included.* If a difference appears, find out whether it is explained by another defect or
has its own cause.

## Your task
Return only the doctors whose counts differ, as \`[{ doctorId: 'D-1', source: 5, target: 4 }, ...]\`,
sorted by doctorId.`,
      hints: [
        'Turn the aggregation result into an object: `Object.fromEntries(rows.map((r) => [r._id, r.count]))`.',
        'Collect all doctor ids from both objects with a Set, sort them, and keep those where the two counts differ (use `|| 0` for absent ones).',
        "`return ids.filter((id) => (source[id] || 0) !== (target[id] || 0)).map((id) => ({ doctorId: id, source: source[id] || 0, target: target[id] || 0 }));`",
      ],
      starter: `// Appointment counts per doctor in the source (from the SQL baseline).
${SOURCE_COUNTS}

// Count the embedded appointments per doctor in the target, then compare.
return db.collection('patients').aggregate([
  // { $unwind: ... },
  // { $group: ... },
]).toArray();
`,
      ordered: true,
      solution: `${SOURCE_COUNTS}
const rows = await db.collection('patients').aggregate([
  { $unwind: '$appointments' },
  { $group: { _id: '$appointments.doctorId', count: { $sum: 1 } } },
]).toArray();
const target = Object.fromEntries(rows.map((r) => [r._id, r.count]));
const ids = [...new Set([...Object.keys(source), ...Object.keys(target)])].sort();
return ids
  .filter((id) => (source[id] || 0) !== (target[id] || 0))
  .map((id) => ({ doctorId: id, source: source[id] || 0, target: target[id] || 0 }));`,
      artifact: {
        results: [{ id: 'TC-06', status: 'fail', bug: 'BUG-6' }],
        bugs: [{
          id: 'BUG-6', title: 'Appointment counts differ for 3 of 5 doctors; cancelled appointments are not migrated', severity: 'Major', priority: 'High',
          steps: 'Count appointments per doctor in the source (SQL GROUP BY) and in the target ($unwind + $group), compare per doctor.',
          expected: 'Equal counts for every doctor (18 appointments in total).',
          actual: 'D-1 5 vs 4 and D-4 2 vs 1 are explained by missing patient 1008 (BUG-4). D-2 4 vs 3 is not: cancelled appointment 5007 was dropped, which the mapping spec does not allow. Target total 15 of 18.',
        }],
      },
    }),
    mongoStep({
      id: 'tgt-transform',
      title: 'Masked Ids and UTC Times',
      blurb: 'Check two transformation rules: national id masking and local-to-UTC conversion.',
      instructions: `# Masked Ids and UTC Times

Two mapping rules, two test cases:

**TC-07, masking.** A masked id is exactly five asterisks followed by four characters. A regular
expression describes that shape, and \`$not\` finds documents that do **not** match it:

\`\`\`js
db.collection('patients').find({ nationalId: { $not: /^[*]{5}.{4}$/ } })
\`\`\`

(\`[*]\` is a literal asterisk, \`{5}\` means five times, \`.{4}\` is any four characters, \`^\` and \`$\` anchor the whole value.)

**TC-08, time zones.** The source stores clinic local time without a zone; in January and February the
clinic is UTC+1. JavaScript converts a local time to UTC if you append the offset:

| Source starts_at | Built string | new Date(...).toISOString() |
|---|---|---|
| \`2026-01-12 09:00\` | \`2026-01-12T09:00:00+01:00\` | \`2026-01-12T08:00:00.000Z\` |
| \`2026-01-19 16:00\` | \`2026-01-19T16:00:00+01:00\` | \`2026-01-19T15:00:00.000Z\` |

The starter contains every source \`starts_at\` by appointment id. Unwind the target appointments,
convert the source value for each \`legacyId\` and compare it with \`startsAt\`. (Appointments that did not
arrive at all are the completeness checks' job; here you only check the ones that are there.)

**From the documents.** Read the rules you are testing:

> ${MAP_M04}

> ${PRIVACY_51}

> ${MAP_M08}

Restated: *When a patient is stored, the nationalId must be five asterisks plus the last four characters,
and each appointment time must be the clinic local time converted to UTC.* Remember the open question on
"CET" from planning: all appointments in this dataset are in January and February, where both readings
give UTC+1, so today's check is unambiguous. Summer dates stay on the question list.

## Your task
Return \`{ unmasked, shifted }\`: the \`_id\`s of patient documents whose nationalId is not masked
(sorted), and the legacyIds of appointments whose \`startsAt\` differs from the converted source time
(sorted ascending).`,
      hints: [
        "A converter: `const toUtc = (local) => new Date(local.replace(' ', 'T') + ':00+01:00').toISOString();`",
        "Flatten the appointments with `aggregate([{ $unwind: '$appointments' }, { $project: { _id: 0, id: '$appointments.legacyId', startsAt: '$appointments.startsAt' } }])`.",
        'Keep the ones where `toUtc(sourceStarts[a.id]) !== a.startsAt`, map to the id and sort numerically. For unmasked, map the found documents to `d._id`.',
      ],
      starter: `// Source starts_at (clinic local time, UTC+1) by appointment id.
${SOURCE_STARTS}

// TODO: find unmasked national ids and appointments whose UTC time is wrong.
return { unmasked: [], shifted: [] };
`,
      solution: `${SOURCE_STARTS}
const toUtc = (local) => new Date(local.replace(' ', 'T') + ':00+01:00').toISOString();
const unmasked = await db.collection('patients')
  .find({ nationalId: { $not: /^[*]{5}.{4}$/ } }, { projection: { _id: 1 } })
  .sort({ _id: 1 })
  .toArray();
const appts = await db.collection('patients').aggregate([
  { $unwind: '$appointments' },
  { $project: { _id: 0, id: '$appointments.legacyId', startsAt: '$appointments.startsAt' } },
]).toArray();
const shifted = appts
  .filter((a) => toUtc(sourceStarts[a.id]) !== a.startsAt)
  .map((a) => a.id)
  .sort((x, y) => x - y);
return { unmasked: unmasked.map((d) => d._id), shifted };`,
      artifact: {
        results: [
          { id: 'TC-07', status: 'fail', bug: 'BUG-7' },
          { id: 'TC-08', status: 'fail', bug: 'BUG-8' },
        ],
        bugs: [
          {
            id: 'BUG-7', title: 'National id stored unmasked in 1 patient document', severity: 'Critical', priority: 'High',
            steps: 'Query patients where nationalId does not match five asterisks followed by four characters.',
            expected: '0 documents; every nationalId looks like *****1234.',
            actual: '1 of 12 documents (P-1005) holds the full national id in clear text. Value withheld from this report. Privacy breach risk: blocks go-live.',
          },
          {
            id: 'BUG-8', title: 'Appointment time shifted by +1 hour (local time stored as UTC)', severity: 'Major', priority: 'High',
            steps: 'Convert each source starts_at from clinic local time (UTC+1) to UTC and compare with appointments.startsAt.',
            expected: 'Every startsAt equals the converted source time.',
            actual: '1 of 15 migrated appointments (5006): startsAt 16:00Z instead of 15:00Z, so the patient sees the appointment one hour late. Check whether DST dates are affected too.',
          },
        ],
      },
    }),
    {
      id: 'reconcile-tool',
      title: 'A Reusable Reconciliation Tool',
      kind: 'implement',
      stage: 'execute',
      concept: 'execute',
      difficulty: 'hard',
      blurb: 'Compare source rows with target documents and list missing, extra and changed fields.',
      instructions: `# A Reusable Reconciliation Tool

Queries found today's defects, but the batch will run again after every fix and in every rehearsal.
QA engineers turn reconciliation into a **reusable function** that any pipeline can call with an export
of the source rows and the target documents, and that reports **three kinds of difference**:

| Kind | Meaning | Example |
|---|---|---|
| missing | a source row has no target document with its id as legacyId | source 1008, no document |
| extra | a target document has no source row | legacyId 9001 |
| changed | both exist, but a field differs from the mapped source value | birthDate 2001-09-15 instead of 2001-09-14 |

"Changed" compares the target with what the **mapping specification** says it should be, not with the
raw source value:

| Target field | Expected value from the source row |
|---|---|
| firstName | first word of full_name after trimming and collapsing spaces |
| lastName | the remaining words joined by one space (empty string when there is only one word) |
| birthDate | birth_date unchanged |
| email | email trimmed and lower-cased (null stays null) |

Precise output makes the report readable and the tests stable:
- \`missing\` and \`extra\`: ids sorted ascending
- \`changed\`: one entry \`{ id, field, expected, actual }\` per differing field, sorted by id, then in the
  field order firstName, lastName, birthDate, email
- a field absent from the target document counts as \`null\` (\`None\` in Python)
- letter case of names is compared as is: the tool reports differences, it never "fixes" them

**From the documents.** The expected values come straight from the *Mapping specification*:

> ${MAP_M02}

> ${MAP_M03}

> ${MAP_M05}

and the runbook's **R-5** ("Field-level reconciliation on all migrated patients. Pass when 0 changed
fields"). Read M-02 once more before you code: "the first word", "all remaining words", "an empty string",
"case is kept" each turn into one test below.

## Your task
Implement \`reconcile(sourceRows, targetDocs)\` (Python: \`reconcile(source_rows, target_docs)\`) and its
helper for the expected values. Run the tests until they all pass.`,
      hints: [
        'Index the targets first (a Map or dict from legacyId to document), then walk the source rows sorted by id: no document means missing, otherwise compare the four fields in order.',
        "Splitting: JavaScript `full_name.trim().split(/\\s+/)`; Python `full_name.split()` (without arguments it already trims and collapses spaces).",
        'Extra ids are the target legacyIds that never appeared among the source ids; collect the source ids in a Set while you walk them.',
      ],
      starter: { javascript: RECONCILE_STARTER_JS, python: RECONCILE_STARTER_PY },
      tests: { javascript: RECONCILE_TESTS_JS, python: RECONCILE_TESTS_PY },
      solution: { javascript: RECONCILE_SOLUTION_JS, python: RECONCILE_SOLUTION_PY },
      artifact: {
        results: [{ id: 'TC-09', status: 'pass' }],
        bugs: [],
      },
    },

    // ================================================================ REPORT
    quizStep('report', 'medium', {
      id: 'report-bugs',
      title: 'Data-Defect Bug Reports',
      blurb: 'Counts, sample ids and a reproducible query, without leaking patient data.',
      instructions: `# Data-Defect Bug Reports

A data defect is rarely one record. A good data bug report answers **how many**, **which ones**, and
**how to find them again**, without copying sensitive data into the bug tracker (which far more people
can read than the patient database).

| Part | Good | Bad |
|---|---|---|
| Title | National id stored unmasked in 1 patient document | Privacy problem in database |
| Scope (count) | 1 of 12 documents | some documents |
| Sample ids | P-1005 | Elena Mockford, NID-TEST-1005 |
| Reproduce | the exact query (the regex check on nationalId) | "look at the patients" |
| Expected vs actual | five asterisks + last 4 characters vs full value in clear text | it is wrong |
| Severity | Critical: privacy breach, blocks go-live | High |

Rules of thumb:
- Use **technical ids** (legacy ids, document ids), never names, birth dates or identity numbers, even in a
  test environment: the habit protects you on the day the data is real.
- Give the **count and the population** ("2 of 18 appointments"): it shows the size of the problem.
- Attach the **query**, not a screenshot of the data: anyone can re-run it after the fix.
- Separate **cause** from **symptom**: the per-doctor count difference for D-1 is a symptom of the missing
  patient; the difference for D-2 has its own cause (cancelled appointments dropped).

## Your task
Answer the questions. Your answers write the Defects section of the final report.`,
      hints: [
        'Ask whether each line would still be safe if the bug tracker were leaked.',
        'A count without its population ("2") is much less useful than "2 of 18".',
        'Symptoms that share a cause belong in one bug, linked from the others.',
      ],
      questions: [
        {
          q: 'Which sample line is appropriate for the bug about the unmasked national id?',
          docTitle: 'Test data guideline TD-4 and privacy policy 5.5',
          doc: '**TD-4** Evidence (query results, screenshots, bug reports) shall reference technical ids only, also for synthetic data, so that the same habit protects real data in production.\n\n**5.5** Tickets, logs, screenshots and reports shall not contain patient names, birth dates or identity numbers. Use technical ids.',
          options: ['Affected: Elena Mockford, national id NID-TEST-1005', 'Affected: 1 of 12 documents, sample id P-1005 (value withheld)', 'Affected: see screenshot of the patient record', 'Affected: one patient born in 2001'],
          answer: 1,
          why: 'A count, its population and a technical id let the developer find the record without the report itself spreading the identity number.',
        },
        {
          q: 'What belongs in a data-defect report? (select all that apply)',
          options: ['The number of affected records and the total checked', 'A few sample ids', 'The query that finds the affected records', 'A full export of the affected patient records'],
          answer: [0, 1, 2],
          why: 'Count, samples and the query make the bug measurable and re-testable. A full export copies health data into the tracker.',
        },
        {
          q: 'D-1 has 5 appointments in the source and 4 in the target. Patient 1008 (missing) had one appointment with D-1. How do you report it?',
          options: ['As a new Critical bug about D-1', 'As a symptom of the missing-patient bug, linked to it; only unexplained differences (D-2) get their own root cause', 'Ignore it', 'Close the missing-patient bug because the counts differ anyway'],
          answer: 1,
          why: 'Explaining every difference is the point of reconciliation: D-1 and D-4 trace back to patient 1008, while D-2 reveals a separate defect (cancelled appointment 5007 dropped).',
        },
        {
          q: 'Which severity fits "1 appointment of 15 stored 1 hour late because local time was saved as UTC"?',
          options: ['Trivial: only one record', 'Major: patients would see wrong times, and the same logic likely affects other dates (for example DST)', 'No bug: the time is close enough', 'Critical: privacy breach'],
          answer: 1,
          why: 'One sample is the symptom; the faulty conversion rule is the defect. Wrong appointment times harm patients, though they are not a privacy breach.',
        },
      ],
      artifact: {
        section: 'Defects',
        md: `| Bug | Severity | Scope | Sample ids |
|---|---|---|---|
| BUG-1 Duplicate patients (case and spaces) | Major | 2 groups, 4 of 12 source rows | 1001 and 1011, 1003 and 1012 |
| BUG-2 Appointments of deleted doctor 4 | Major | 2 of 18 appointments | 5009, 5014 |
| BUG-3 Prescriptions end before start | Major | 2 of 8 prescriptions | 7003, 7007 |
| BUG-4 Patient missing after migration | Critical | 1 of 12 patients, 2 appointments | 1008 (5009, 5010) |
| BUG-5 Rehearsal record left in target | Minor | 1 extra document | 9001 |
| BUG-6 Per-doctor counts differ, cancelled not migrated | Major | 3 of 5 doctors, 15 of 18 appointments | D-2 (5007) |
| BUG-7 National id not masked | Critical | 1 of 12 documents | P-1005 |
| BUG-8 Appointment time shifted by +1 hour | Major | 1 of 15 migrated appointments | 5006 |

No names, birth dates or identity numbers are included; every defect has a re-runnable query.`,
      },
    }),
    quizStep('report', 'medium', {
      id: 'report-signoff',
      title: 'Migration Sign-Off: Go or No-Go',
      blurb: 'Compare the results with the exit criteria and recommend a decision.',
      instructions: `# Migration Sign-Off: Go or No-Go

The sign-off report is where your evidence becomes a **decision**. It compares the results with the
**exit criteria** agreed in the plan, lists what blocks go-live and says what must happen for a "go".

| Exit criterion | Result | Met? |
|---|---|---|
| Every source patient once in target, no extras | 1 missing (1008), 1 extra (9001) | no |
| Per-doctor counts match or are explained | D-2 unexplained: cancelled appointments dropped | no |
| Zero unmasked national ids | 1 document (P-1005) | no |
| Transformation rules verified | UTC conversion wrong for 5006; names and fields OK (TC-09) | no |
| Source data quality agreed | duplicates, orphans and bad dates found, decisions pending | no |
| Rehearsal under 4 hours, rollback rehearsed | ops rehearsal: 2 h 40 min, rollback practised | yes |

A good recommendation is **specific**: "No-go" alone helps nobody; "No-go until BUG-4, BUG-6, BUG-7 and
BUG-8 are fixed and a full re-run of the reconciliation is clean" tells everyone what to do next.
Source data issues (duplicates, orphans) often need a **business decision** (merge? keep with a
placeholder doctor?) rather than a code fix: name who decides.

The legacy system stays read-only and remains the system of record until the re-run passes.

## Your task
Answer the questions. Your answers write the sign-off section of the final report.`,
      hints: [
        'Health data plus a privacy defect: what does that mean for the decision?',
        'A fix is only proven by re-running the same checks on a fresh batch.',
        'Some findings need an owner and a decision, not a developer.',
      ],
      questions: [
        {
          q: 'Given the results, what is your recommendation?',
          options: ['Go: most records are fine', 'Go, and fix the bugs in production next week', 'No-go: a patient is missing and an identity number is unmasked; re-test after the fixes', 'Cancel the migration project'],
          answer: 2,
          why: 'Data loss and a privacy breach in health data both fail Critical exit criteria. The project is not cancelled; the cutover is postponed until the evidence is clean.',
        },
        {
          q: 'What must happen before you can sign off "go"? (select all that apply)',
          options: ['Fix BUG-4, BUG-6, BUG-7 and BUG-8 in the batch', 'Re-run the whole migration on a fresh snapshot and repeat every reconciliation check', 'Get business decisions on the duplicate patients and the orphan appointments', 'Manually edit the 4 wrong documents in MongoDB'],
          answer: [0, 1, 2],
          why: 'Fix the cause, re-run everything, and settle the data decisions. Hand-editing documents fixes this run only; the next batch would bring the defects back.',
        },
        {
          q: 'The duplicate patients 1001/1011 and 1003/1012: who decides what happens to them?',
          options: ['The tester merges them in the test database', 'The data owner at the clinic (with medical records staff) decides whether and how to merge before migration', 'The migration script deletes the second record automatically', 'Nobody: duplicates are harmless'],
          answer: 1,
          why: 'Merging patient records changes medical history; it needs an accountable owner. QA provides the evidence and re-tests the outcome.',
        },
        {
          q: 'Until the re-run passes, which system is the system of record?',
          options: ['The new MongoDB store', 'Both, writing to each', 'The legacy PostgreSQL system, kept read-only for the cutover and fully available as the rollback path', 'Neither'],
          answer: 2,
          why: 'Keeping the legacy system authoritative and intact is what makes the rollback safe.',
        },
      ],
      artifact: {
        section: 'Sign-off',
        md: `**Recommendation: NO-GO** for the planned cutover.

| Exit criterion | Status |
|---|---|
| Completeness (keys) | not met: 1 missing patient, 1 extra record |
| Per-doctor counts | not met: cancelled appointments dropped |
| Privacy (masking) | not met: 1 unmasked national id |
| Transformation rules | not met: UTC conversion; names and fields OK |
| Source data quality | decisions pending: duplicates, orphans, prescription dates |
| Performance and rollback | met: 2 h 40 min rehearsal, rollback practised |

**Conditions for GO:** BUG-4, BUG-6, BUG-7 and BUG-8 fixed in the batch code; data owner decisions on
BUG-1 and BUG-2 applied in the source; BUG-3 corrected before wave 2; rehearsal target emptied (BUG-5);
full re-run on a fresh snapshot with every reconciliation check clean.

Until then the legacy system remains the system of record and the rollback path.`,
      },
    }),
  ],
};
