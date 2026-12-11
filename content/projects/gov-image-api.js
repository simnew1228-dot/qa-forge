'use strict';
const { quiz } = require('../quiz');
const { pwToTs } = require('../shared');

/*
 * GovImage: a government REST API for ID-card / passport photos and document scans.
 * The API runs on the local demo server under /api/gov/... (main/services/demo-server.js),
 * with bug variants named gov-*-bug for the Playwright API steps.
 */

// ------------------------------------------------------------------ project dataset
const seedSql = `
CREATE TABLE citizens (
  id text PRIMARY KEY,
  national_id text NOT NULL,
  full_name text NOT NULL,
  birth_date date NOT NULL,
  region text NOT NULL
);
CREATE TABLE applications (
  id int PRIMARY KEY,
  citizen_id text NOT NULL,
  doc_type text NOT NULL,
  submitted_on date NOT NULL,
  status text NOT NULL
);
CREATE TABLE images (
  id text PRIMARY KEY,
  application_id int,
  citizen_id text NOT NULL,
  doc_type text NOT NULL,
  format text NOT NULL,
  size_bytes int NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  status text NOT NULL,
  reason text,
  reviewed_by text,
  uploaded_at timestamp NOT NULL
);
INSERT INTO citizens VALUES
  ('CIT-1', '85041212345', 'Anna Novak', '1985-04-12', 'North'),
  ('CIT-2', '90111554321', 'Ben Okafor', '1990-11-15', 'South'),
  ('CIT-3', '77030398765', 'Carla Diaz', '1977-03-03', 'East'),
  ('CIT-4', '01022811223', 'David Kim', '2001-02-28', 'West'),
  ('CIT-5', '66120744556', 'Eva Horvat', '1966-12-07', 'North'),
  ('CIT-6', '95060533441', 'Farid Haddad', '1995-06-05', 'South');
INSERT INTO applications VALUES
  (1, 'CIT-1', 'passport', '2026-10-01', 'issued'),
  (2, 'CIT-2', 'id-card', '2026-10-03', 'refused'),
  (3, 'CIT-3', 'passport', '2026-10-05', 'in-review'),
  (4, 'CIT-4', 'id-card', '2026-10-06', 'issued'),
  (5, 'CIT-5', 'passport', '2026-10-08', 'in-review'),
  (6, 'CIT-6', 'id-card', '2026-10-09', 'submitted'),
  (7, 'CIT-9', 'passport', '2026-10-10', 'in-review'),
  (8, 'CIT-12', 'id-card', '2026-10-11', 'issued');
INSERT INTO images VALUES
  ('IMG-1001', 1, 'CIT-1', 'passport-photo', 'jpeg', 845000, 900, 900, 'approved', NULL, 'OFF-7', '2026-10-01 09:12'),
  ('IMG-1002', 2, 'CIT-2', 'id-photo', 'png', 1290000, 800, 800, 'rejected', 'Face is not clearly visible', 'OFF-7', '2026-10-03 10:40'),
  ('IMG-1003', 3, 'CIT-3', 'passport-photo', 'jpeg', 3145728, 1000, 1000, 'approved', NULL, 'OFF-2', '2026-10-05 08:55'),
  ('IMG-1004', 3, 'CIT-3', 'document-scan', 'png', 1800000, 2480, 3508, 'approved', NULL, 'OFF-2', '2026-10-05 09:01'),
  ('IMG-1005', 4, 'CIT-4', 'id-photo', 'png', 2097152, 600, 600, 'approved', NULL, 'OFF-2', '2026-10-06 13:30'),
  ('IMG-1006', 4, 'CIT-4', 'document-scan', 'jpeg', 5242880, 2480, 3508, 'approved', NULL, 'OFF-2', '2026-10-06 13:34'),
  ('IMG-1007', 5, 'CIT-5', 'passport-photo', 'jpeg', 990000, 1300, 1300, 'approved', NULL, 'OFF-7', '2026-10-08 15:10'),
  ('IMG-1008', 5, 'CIT-5', 'passport-photo', 'jpeg', 4000000, 1200, 1200, 'rejected', 'File is larger than 2 MB', 'OFF-7', '2026-10-08 15:02'),
  ('IMG-1009', 6, 'CIT-6', 'id-photo', 'gif', 700000, 800, 800, 'approved', NULL, 'OFF-2', '2026-10-09 11:45'),
  ('IMG-1010', 6, 'CIT-6', 'id-photo', 'jpeg', 650000, 599, 800, 'rejected', 'Photo is too small', 'OFF-2', '2026-10-09 11:20'),
  ('IMG-1011', 6, 'CIT-6', 'id-photo', 'jpeg', 720000, 800, 1200, 'validated', NULL, 'OFF-2', '2026-10-09 12:05'),
  ('IMG-1012', 7, 'CIT-9', 'passport-photo', 'jpeg', 810000, 900, 900, 'received', NULL, NULL, '2026-10-10 16:20'),
  ('IMG-1013', 8, 'CIT-12', 'id-photo', 'png', 1500000, 700, 700, 'approved', NULL, 'OFF-2', '2026-10-11 09:30');
`;

const seedMongo = {
  processing_events: [
    { _id: 'EV-01', imageId: 'IMG-1001', type: 'uploaded', by: 'CIT-1', at: '2026-10-01T09:12:00Z' },
    { _id: 'EV-02', imageId: 'IMG-1001', type: 'validated', by: 'OFF-7', at: '2026-10-01T10:00:00Z' },
    { _id: 'EV-03', imageId: 'IMG-1001', type: 'approved', by: 'OFF-7', at: '2026-10-01T10:05:00Z' },
    { _id: 'EV-04', imageId: 'IMG-1002', type: 'rejected', by: 'OFF-7', at: '2026-10-03T11:15:00Z', reason: 'Face is not clearly visible' },
    { _id: 'EV-05', imageId: 'IMG-1004', type: 'approved', by: 'OFF-2', at: '2026-10-05T11:20:00Z' },
    { _id: 'EV-06', imageId: 'IMG-1005', type: 'approved', by: 'OFF-2', at: '2026-10-06T14:02:00Z' },
    { _id: 'EV-07', imageId: 'IMG-1007', type: 'validated', by: 'OFF-7', at: '2026-10-08T15:25:00Z' },
    { _id: 'EV-08', imageId: 'IMG-1007', type: 'approved', by: 'OFF-7', at: '2026-10-08T15:30:00Z' },
    { _id: 'EV-09', imageId: 'IMG-1011', type: 'validated', by: 'OFF-2', at: '2026-10-09T12:30:00Z' },
    { _id: 'EV-10', imageId: 'IMG-1013', type: 'approved', by: 'OFF-2', at: '2026-10-11T10:10:00Z' },
  ],
  audit_logs: [
    { _id: 'LOG-01', imageId: 'IMG-1001', actor: 'OFF-7', role: 'officer', action: 'status-change', to: 'validated', at: '2026-10-01T10:00:01Z' },
    { _id: 'LOG-02', imageId: 'IMG-1001', actor: 'OFF-7', role: 'officer', action: 'status-change', to: 'approved', at: '2026-10-01T10:05:01Z' },
    { _id: 'LOG-03', imageId: 'IMG-1002', actor: 'OFF-7', role: 'officer', action: 'status-change', to: 'rejected', reason: 'Face is not clearly visible', at: '2026-10-03T11:15:01Z' },
    { _id: 'LOG-04', imageId: 'IMG-1004', actor: 'OFF-2', role: 'officer', action: 'status-change', to: 'approved', at: '2026-10-05T11:20:01Z' },
    { _id: 'LOG-05', imageId: 'IMG-1007', actor: 'OFF-7', role: 'officer', action: 'status-change', to: 'validated', at: '2026-10-08T15:25:01Z' },
    { _id: 'LOG-06', imageId: 'IMG-1013', actor: 'OFF-2', role: 'officer', action: 'status-change', to: 'approved', at: '2026-10-11T10:10:01Z' },
    { _id: 'LOG-07', imageId: 'IMG-1001', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Border check, flight LX 318', at: '2026-10-12T08:00:00Z' },
    { _id: 'LOG-08', imageId: 'IMG-1004', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Passport renewal check', at: '2026-10-12T17:59:00Z' },
    { _id: 'LOG-09', imageId: 'IMG-1003', actor: 'AGY-5', role: 'agency', action: 'read', purpose: '', at: '2026-10-13T10:30:00Z' },
    { _id: 'LOG-10', imageId: 'IMG-1005', actor: 'AGY-5', role: 'agency', action: 'read', at: '2026-10-13T11:00:00Z' },
    { _id: 'LOG-11', imageId: 'IMG-1013', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Identity check at the border', at: '2026-10-14T22:40:00Z' },
    { _id: 'LOG-12', imageId: 'IMG-1001', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Follow-up check', at: '2026-10-15T18:00:00Z' },
    { _id: 'LOG-13', imageId: 'IMG-1002', actor: 'OFF-7', role: 'officer', action: 'read', at: '2026-10-15T20:15:00Z' },
    { _id: 'LOG-14', imageId: 'IMG-1006', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Visa application check', at: '2026-10-16T07:59:00Z' },
    { _id: 'LOG-15', imageId: 'IMG-1011', actor: 'AGY-5', role: 'agency', action: 'read', purpose: 'Residence permit check', at: '2026-10-16T12:45:00Z' },
  ],
};

// ------------------------------------------------------------------ shared reference text
const API_REF = `## The API under test: GovImage
GovImage runs locally inside QA Forge. Paths are relative to its base URL, for example
\`request.get('/api/gov/images/IMG-1001')\`. Only image *metadata* is sent, never real image bytes.

| Method and path | Who may call it | Success | Typical errors |
|---|---|---|---|
| \`POST /api/gov/images\` | citizen (own national ID only), officer | 201 + image, \`Location\` header | 400, 401, 403, 413, 415, 422 |
| \`GET /api/gov/images/:id\` | citizen (own images), officer, agency (needs an \`X-Purpose\` header) | 200 + image | 400, 401, 403, 404 |
| \`PATCH /api/gov/images/:id/status\` | officer | 200 + image | 400, 401, 403, 404, 409 |
| \`GET /api/gov/images/:id/audit\` | officer | 200 + \`{ imageId, entries }\` | 401, 403, 404 |

Upload body: \`{ citizenId: '85041212345', docType: 'passport-photo', format: 'jpeg', sizeBytes: 845000, width: 900, height: 900 }\`

| Rule | Value | Error |
|---|---|---|
| Required fields | citizenId, docType, format, sizeBytes, width, height | 400 |
| docType | id-photo, passport-photo, document-scan | 400 |
| format | jpeg or png | 415 |
| sizeBytes | at most 2097152 (2 MB) | 413 |
| width and height of photos (not scans) | 600 to 1200 px, both ends included | 422 |
| Status lifecycle | received to validated or rejected; validated to approved or rejected | 409 |
| Rejecting | needs a non-empty \`reason\` | 400 |

Test tokens: send the header \`Authorization: Bearer <token>\`.

| Token | Role | Who |
|---|---|---|
| \`citizen-anna\` | citizen | Anna Novak, national ID 85041212345 |
| \`citizen-ben\` | citizen | Ben Okafor, national ID 90111554321 |
| \`officer-olga\` | officer | Olga Berg, actor id OFF-7 |
| \`agency-border\` | agency | Border Police, actor id AGY-3 |

Existing images: **IMG-1001** (Anna, approved) and **IMG-1002** (Ben, rejected). An image response looks like
\`{ id, citizenId: '*******2345', docType, format, sizeBytes, width, height, status, reason, createdAt, updatedAt }\`:
the national ID is always masked, only its last 4 digits are visible.
An audit entry looks like \`{ at, actor: 'OFF-7', role: 'officer', action: 'status-change', from: 'received', to: 'validated', reason }\`
(other actions: \`upload\`, \`read\`, \`read-audit\`).

## How you are graded
Your tests run against the **correct API** (they must pass) and then against **broken versions** of it
(they must fail). A test that passes on a broken API would let that bug reach citizens.

> **JavaScript / TypeScript:** \`await request.post('/api/gov/images', { headers: { Authorization: 'Bearer citizen-anna' }, data: { ... } })\`,
> then \`response.status()\` and \`await response.json()\`. Also \`request.get\`, \`request.patch\`.
>
> **Python:** \`api_request_context.post("/api/gov/images", headers={"Authorization": "Bearer citizen-anna"}, data={...})\`,
> then \`response.status\` and \`response.json()\`, checked with plain \`assert\`.
> Requires the Python Playwright package (Settings, Environment, *Install Python Playwright*).`;

const DATA_SQL = `**Tables** (a fresh copy for every run):

| Table | Columns |
|---|---|
| \`citizens\` | id, national_id, full_name, birth_date, region |
| \`applications\` | id, citizen_id, doc_type, submitted_on, status |
| \`images\` | id, application_id, citizen_id, doc_type, format, size_bytes, width, height, status, reason, reviewed_by, uploaded_at |`;

const DATA_MONGO = `**Collections** (a fresh copy for every run):

| Collection | Example document |
|---|---|
| \`processing_events\` | \`{ _id: 'EV-03', imageId: 'IMG-1001', type: 'approved', by: 'OFF-7', at: '2026-10-01T10:05:00Z' }\` |
| \`audit_logs\` | \`{ _id: 'LOG-07', imageId: 'IMG-1001', actor: 'AGY-3', role: 'agency', action: 'read', purpose: 'Border check', at: '2026-10-12T08:00:00Z' }\` |

All times are UTC.`;

// ------------------------------------------------------------------ source documents
const FSD_MD = `**GovImage Functional Specification (FSD), version 1.3, section 5: Photo and document intake**
Owner: Directorate of Civil Registration, Digital Services Unit. Status: approved for pilot.

**5.1** The System shall accept image submissions from a Citizen for their own record, or from a Registry Officer on behalf of a registered Citizen.

**5.2** Each submission must include the Citizen's national identification number (11 digits), the document type (ID photograph, passport photograph or supporting document scan), the file format, the file size and the pixel dimensions. A submission with a missing element shall be refused.

**5.3** Only JPEG and PNG files shall be accepted. Other formats must be refused with an "unsupported format" error.

**5.4** The maximum file size is 2 MB.

**5.5** Photographs must be between 600 and 1200 pixels in width and height.

**5.6** A submission that passes the automated checks is stored with the status RECEIVED and acknowledged to the sender.

**5.7** A Registry Officer shall validate each RECEIVED image before it can be approved. A VALIDATED image is either APPROVED or REJECTED. RECEIVED images that are obviously unsuitable may be rejected directly.

**5.8** A rejection must state the reason, which is shown to the Citizen.

**5.9** APPROVED and REJECTED are final. A Citizen who wants to replace an image submits a new one.`;

const OPENAPI_MD = `**GovImage API, OpenAPI 3.0 contract (excerpt), version 1.3.0**

\`\`\`yaml
openapi: 3.0.3
info: { title: GovImage API, version: 1.3.0 }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer }
  schemas:
    ImageUpload:
      type: object
      required: [citizenId, docType, format, sizeBytes, width, height]
      properties:
        citizenId: { type: string, pattern: '^[0-9]{11}$' }
        docType:   { type: string, enum: [id-photo, passport-photo, document-scan] }
        format:    { type: string, enum: [jpeg, png] }
        sizeBytes: { type: integer, minimum: 1, maximum: 2097152 }
        width:     { type: integer, minimum: 1, description: 600-1200 for photos }
        height:    { type: integer, minimum: 1, description: 600-1200 for photos }
    Image:
      type: object
      properties:
        id:        { type: string, example: IMG-1001 }
        citizenId: { type: string, description: masked, last 4 digits only, example: '*******2345' }
        status:    { type: string, enum: [received, validated, approved, rejected] }
        reason:    { type: string, nullable: true }
security: [ { bearerAuth: [] } ]
paths:
  /api/gov/images:
    post:
      requestBody: { content: { application/json: { schema: { $ref: '#/components/schemas/ImageUpload' } } } }
      responses:
        '201': { description: Created (status received), headers: { Location: {} } }
        '400': { description: Missing or invalid field }
        '401': { description: Missing or invalid token }
        '403': { description: Role not allowed or not the citizen's own ID }
        '413': { description: File larger than 2097152 bytes }
        '415': { description: Format not jpeg or png }
        '422': { description: Photo dimensions out of range, or unknown citizen }
  /api/gov/images/{id}:
    get:
      parameters:
        - { name: X-Purpose, in: header, required: false, description: Required for the agency role }
      responses: { '200': {}, '400': {}, '401': {}, '403': {}, '404': {} }
  /api/gov/images/{id}/status:
    patch:
      requestBody: { content: { application/json: { schema: { properties: { status: {}, reason: {} } } } } }
      responses: { '200': {}, '400': {}, '401': {}, '403': {}, '404': {}, '409': { description: Transition not allowed } }
  /api/gov/images/{id}/audit:
    get:
      responses: { '200': {}, '401': {}, '403': {}, '404': {} }
\`\`\``;

const ROLES_MD = `**GovImage Role and Permission Matrix, version 2.0** (annex C to the FSD)

| Action | Citizen | Registry Officer | Partner Agency |
|---|---|---|---|
| Upload image | Own record only | Any registered citizen | No |
| Read image | Own images only | All images | Yes (1) |
| Change status | No | Yes | No |
| Read audit trail | No | Yes | No |

(1) A Partner Agency may read images for a stated legal purpose only (see Data Protection Policy, P-5).

Requests without a valid token are rejected before any permission is evaluated.`;

const PRIVACY_MD = `**Directorate of Civil Registration: Data Protection Policy for GovImage (excerpt)**

**P-4 Masking.** The national identification number shall not be disclosed in full by any interface, log or report.
At most the last four digits may be displayed.

**P-5 Purpose limitation.** A Partner Agency must state the legal purpose of every access. Access by a Partner Agency
is permitted during the office hours of the Directorate (08:00 to 18:00) only.

**P-6 Retention.** Rejected images are kept for 90 days. Approved images are kept for the validity of the document plus
one year. Data that is no longer necessary shall be deleted without undue delay.

**P-7 Data subject rights.** Every stored image must be linked to a registered Citizen, so that access, correction and
deletion requests can be honoured.`;

const SECURITY_MD = `**Government API Security Standard GAS-2, aligned with the OWASP API Security Top 10 (2023), excerpt**

**API1 Broken Object Level Authorization.** Every endpoint that receives an object identifier shall check that the
caller may access that specific object. Changing an identifier in the path must never grant access to another
person's data.

**API2 Broken Authentication.** Every request shall carry a valid bearer token. Missing or invalid tokens are
answered with 401 and no data.

**API4 Unrestricted Resource Consumption.** Each client is limited to 600 requests per minute. Excess requests are
answered with 429 and a Retry-After header. Request payloads have documented maximum sizes.

**API5 Broken Function Level Authorization.** Administrative functions (such as changing a status) shall be
restricted to the roles that need them, enforced on the server.`;

const AUDIT_MD = `**GovImage Audit and Logging Requirements (AUD), version 1.1**

**AUD-1** Every upload, read, status change and audit-trail read shall be recorded with: timestamp (UTC), actor id,
actor role, action and image id.

**AUD-2** A status change shall additionally record the previous status, the new status and, for rejections, the reason.

**AUD-3** A read by a Partner Agency shall additionally record the stated purpose.

**AUD-4** Audit entries shall not contain the full national identification number.

**AUD-5** The audit trail is append-only and retained for 10 years.

**AUD-6** An action whose audit entry cannot be written shall not take effect.`;

const SEQUENCE_MD = `**Sequence diagram: image submission and review (from the solution design, version 1.2)**

\`\`\`text
Citizen Portal  ->  GovImage API         : POST /api/gov/images (Bearer token, metadata)
GovImage API    ->  Identity Service     : verify token, get role and national ID
GovImage API    ->  Validation Service   : check format, size, dimensions
Validation Svc  -->  GovImage API         : ok, or error code (413 / 415 / 422)
GovImage API    ->  Audit Log            : append "upload"
GovImage API    -->  Citizen Portal       : 201 Created, status RECEIVED (or 4xx)
GovImage API    ->  Review Queue         : enqueue(imageId)
Officer Desk    ->  GovImage API         : PATCH /status VALIDATED, then APPROVED or REJECTED (+ reason)
GovImage API    ->  Audit Log            : append "status-change"
GovImage API    ->  Notification Service : notify citizen (approved, or rejected with reason)
\`\`\``;

const TESTDATA_MD = `**Test Data Guideline for Civil Registration systems, TD version 3 (excerpt)**

**TD-1** Only synthetic citizens may be used in test environments. Copies of production data are not permitted.

**TD-2** Use the published synthetic identities of annex B: Anna Novak (85041212345), Ben Okafor (90111554321),
Carla Diaz (77030398765).

**TD-3** Test tokens are issued per role (citizen, officer, agency) by the test identity provider and must never be
used outside the test environment.

**TD-4** Test data is reset after every test cycle.

**TD-5** For performance tests, anonymised extracts may be used with the approval of the Data Protection Officer.`;

const docs = [
  {
    id: 'fsd-photo-rules', type: 'FSD', title: 'Functional specification, section 5: Photo and document intake', md: FSD_MD,
    plain: [
      'When a citizen uploads, the system must only accept images for their own national ID; an officer may upload for any registered citizen.',
      'When any of the six fields (national ID, document type, format, size, width, height) is missing, the system must refuse the upload.',
      'When the format is not JPEG or PNG, the system must refuse the upload with an unsupported-format error (415).',
      'When the file is larger than 2 MB, the system must refuse it. Ambiguous: is 2 MB 2000000 or 2097152 bytes? The API contract says 2097152.',
      'When a photograph is narrower or lower than 600 px, or wider or higher than 1200 px, the system must refuse it. Ambiguous: are 600 and 1200 included, and do scans count? Confirmed: both included, scans exempt.',
      'When an upload passes all checks, the system must store it as RECEIVED and acknowledge it (201).',
      'When an officer approves an image, the image must already be VALIDATED.',
      'When an officer rejects an image, the system must require a reason.',
      'When an image is APPROVED or REJECTED, the system must refuse any further status change.',
    ],
    tests: [
      'Upload exactly 2097152 bytes: accepted; 2097153 bytes: 413',
      'Photo 600 x 600 and 1200 x 1200: accepted; 599 or 1201 in either dimension: 422',
      'Scan of 2480 x 3508 px: accepted (no pixel rule for scans)',
      'GIF or BMP: 415',
      'Each required field missing in turn: 400 naming the field',
      'Citizen uploads for another national ID: 403',
      'received to approved: 409; validated to approved: 200',
      'Reject without reason: 400; with reason: 200 and reason stored',
      'Any change on an approved or rejected image: 409',
    ],
    unlockedBy: 'read-the-spec',
  },
  {
    id: 'openapi-contract', type: 'API contract', title: 'OpenAPI 3.0 contract for /api/gov (excerpt)', md: OPENAPI_MD,
    plain: [
      'When a request has no valid bearer token, the API must answer 401.',
      'When an upload is valid, the API must answer 201 with a Location header and status received.',
      'When sizeBytes is above 2097152, the API must answer 413; when the format is not jpeg or png, 415; when photo dimensions are out of range or the citizen is unknown, 422.',
      'When the API returns an image, citizenId must be masked to the last 4 digits.',
      'When an agency reads an image, it must send the X-Purpose header. Ambiguous: the contract marks the header "required: false" and only explains the agency rule in a description.',
      'When a status change is not allowed from the current status, the API must answer 409.',
    ],
    tests: [
      'Contract test: every response code and field of the Image schema',
      'POST valid upload: 201, Location header, body.status = received',
      'GET without token: 401; with an unknown token: 401',
      'Agency GET without X-Purpose: 400; with X-Purpose: 200',
      'citizenId in every response matches the masked pattern',
      'PATCH an impossible transition: 409',
    ],
    unlockedBy: 'read-the-spec',
  },
  {
    id: 'privacy-policy', type: 'Compliance', title: 'Data protection policy for GovImage (P-4 to P-7)', md: PRIVACY_MD,
    plain: [
      'When any interface, log or report shows a national ID, it must show at most the last four digits.',
      'When a partner agency reads data, it must state a legal purpose.',
      'When a partner agency reads data outside 08:00 to 18:00, the access must be refused. Ambiguous: which time zone, and is 18:00 itself allowed?',
      'When an image is rejected, it must be deleted after 90 days. Ambiguous: 90 days from upload or from rejection?',
      'When an image is stored, it must belong to a registered citizen.',
    ],
    tests: [
      'Search every response, log and report for a full 11-digit national ID: none found',
      'Agency read without a purpose: refused (and none in the audit data)',
      'Agency reads at 07:59, 08:00, 17:59 and 18:00: only 08:00 and 17:59 allowed',
      'Rejected image older than 90 days: deleted',
      'Data audit: no image without a registered citizen',
    ],
    unlockedBy: 'scope-and-risks',
  },
  {
    id: 'test-data-guideline', type: 'Test data guideline', title: 'Test data guideline TD-1 to TD-5', md: TESTDATA_MD,
    plain: [
      'When we test, we must use synthetic citizens only, never copies of production data.',
      'When a test needs a citizen, it must use the annex B identities (Anna, Ben, Carla).',
      'When a test needs a role, it must use the test token for that role, only in the test environment.',
      'When a test cycle ends, the test data must be reset.',
      'When performance tests need volume, anonymised extracts may be used with DPO approval. Ambiguous: what counts as anonymised, and does it contradict TD-1?',
    ],
    tests: [
      'Check test scripts and fixtures contain only annex B identities',
      'Check each role has its own test token and none is reused in other environments',
      'Ask the DPO before any performance test with extracted data',
    ],
    unlockedBy: 'scope-and-risks',
  },
  {
    id: 'security-standard', type: 'Security', title: 'Government API security standard GAS-2 (OWASP API Top 10 excerpt)', md: SECURITY_MD,
    plain: [
      'When a caller asks for an object by id, the API must check that this caller may see this specific object.',
      'When a request has a missing or invalid token, the API must answer 401 and return no data.',
      'When a client sends more than 600 requests in a minute, the API must answer 429 with Retry-After. Ambiguous: is a "client" a token, a user or an IP address?',
      'When a role does not need an administrative function, the server must refuse it.',
    ],
    tests: [
      'Ben reads Anna\'s image: 403 (BOLA)',
      'No token and a forged token: 401, empty of data',
      'Request 601 in one minute with one token: 429 and Retry-After',
      'Citizen and agency try to change a status: 403',
    ],
    unlockedBy: 'approach-and-criteria',
  },
  {
    id: 'audit-requirements', type: 'Compliance', title: 'Audit and logging requirements AUD-1 to AUD-6', md: AUDIT_MD,
    plain: [
      'When anyone uploads, reads, changes a status or reads the audit trail, the system must write an audit entry with UTC time, actor, role, action and image id.',
      'When a status changes, the entry must also hold the old status, the new status and the reason for rejections.',
      'When an agency reads an image, the entry must hold the stated purpose.',
      'When an audit entry is written, it must not contain the full national ID.',
      'When an audit entry exists, nobody may change or delete it for 10 years.',
      'When the audit entry cannot be written, the action itself must not happen. Ambiguous: should refused attempts (401, 403) be audited too?',
    ],
    tests: [
      'After received, validated, approved: two status-change entries with from, to and actor',
      'Agency read: audit entry with purpose',
      'Audit entries contain no full national ID',
      'Data audit: every approval event has a matching audit entry',
    ],
    unlockedBy: 'status-transitions',
  },
  {
    id: 'upload-sequence', type: 'Sequence diagram', title: 'Sequence: submission, validation, review queue, notification', md: SEQUENCE_MD,
    plain: [
      'When the portal uploads, the API must verify the token before anything else.',
      'When the token is valid, the validation service must check format, size and dimensions before anything is stored.',
      'When validation passes, the API must write the upload audit entry, answer 201 and put the image in the review queue.',
      'When an officer changes the status, the API must write a status-change audit entry and notify the citizen.',
      'Missing: what happens when the notification service is down? Is the approval kept and the notification retried?',
    ],
    tests: [
      'Invalid token with an invalid file: 401, not 413 (token checked first)',
      'Rejected upload (413, 415, 422): nothing stored, no queue entry',
      'Approve an image: audit entry and a notification to the citizen',
      'Notification service down during approval: ask the analyst, then test the agreed behaviour',
    ],
    unlockedBy: 'status-transitions',
  },
  {
    id: 'role-matrix', type: 'Permission matrix', title: 'Role and permission matrix (annex C)', md: ROLES_MD,
    plain: [
      'When a citizen uploads or reads, the system must limit them to their own record.',
      'When an officer acts, the system must allow upload for any registered citizen, reading, status changes and audit reads.',
      'When an agency acts, the system must allow reading only, with a stated purpose.',
      'When a request has no valid token, the system must reject it before checking permissions.',
      'Missing: may an agency read images that are not yet approved?',
    ],
    tests: [
      'Every cell of the matrix as an API test, especially the "No" cells (403)',
      'Agency upload, status change and audit read: 403',
      'Citizen reads another citizen\'s image: 403',
      'Agency reads a received image: ask the analyst which answer is expected',
    ],
    unlockedBy: 'access-matrix',
  },
];

// ------------------------------------------------------------------ helpers
const step = (stage, def, artifact) => ({ ...quiz({ ...def, concept: stage }), stage, ...(artifact ? { artifact } : {}) });
const toTs = (js, edits = []) => edits.reduce((s, [from, to]) => s.split(from).join(to), pwToTs(js));
function api(o) {
  const ts = (code) => toTs(code, o.tsEdits);
  return {
    kind: 'playwright', concept: 'execute', stage: 'execute', ...o,
    instructions: `${o.instructions}\n\n${API_REF}`,
    starter: { javascript: o.starter.javascript, typescript: ts(o.starter.javascript), python: o.starter.python },
    solution: { javascript: o.solution.javascript, typescript: ts(o.solution.javascript), python: o.solution.python },
  };
}

// ------------------------------------------------------------------ Playwright code
const UPLOAD_JS_HEAD = `const { test, expect } = require('@playwright/test');

const ANNA = { Authorization: 'Bearer citizen-anna' };
const VALID_PHOTO = { citizenId: '85041212345', docType: 'passport-photo', format: 'jpeg', sizeBytes: 845000, width: 900, height: 900 };
`;
const UPLOAD_PY_HEAD = `from playwright.sync_api import APIRequestContext

ANNA = {"Authorization": "Bearer citizen-anna"}
VALID_PHOTO = {"citizenId": "85041212345", "docType": "passport-photo", "format": "jpeg", "sizeBytes": 845000, "width": 900, "height": 900}
`;

const ACCESS_JS_HEAD = `const { test, expect } = require('@playwright/test');

const ANNA = { Authorization: 'Bearer citizen-anna' };
const BEN = { Authorization: 'Bearer citizen-ben' };
const PHOTO = { citizenId: '85041212345', docType: 'id-photo', format: 'png', sizeBytes: 640000, width: 800, height: 800 };
`;
const ACCESS_PY_HEAD = `from playwright.sync_api import APIRequestContext

ANNA = {"Authorization": "Bearer citizen-anna"}
BEN = {"Authorization": "Bearer citizen-ben"}
PHOTO = {"citizenId": "85041212345", "docType": "id-photo", "format": "png", "sizeBytes": 640000, "width": 800, "height": 800}
`;

const FLOW_JS_HEAD = `const { test, expect } = require('@playwright/test');

const ANNA = { Authorization: 'Bearer citizen-anna' };
const OLGA = { Authorization: 'Bearer officer-olga' };
const PHOTO = { citizenId: '85041212345', docType: 'passport-photo', format: 'jpeg', sizeBytes: 910000, width: 1000, height: 1000 };

// Anna uploads a fresh photo; returns its id (for example 'IMG-2042').
async function uploadPhoto(request) {
  const response = await request.post('/api/gov/images', { headers: ANNA, data: PHOTO });
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}

// Officer Olga asks for a status change, e.g. setStatus(request, id, { status: 'validated' }).
function setStatus(request, id, data) {
  return request.patch(\`/api/gov/images/\${id}/status\`, { headers: OLGA, data });
}
`;
const FLOW_TS_EDITS = [
  ["import { test, expect } from '@playwright/test';", "import { test, expect } from '@playwright/test';\nimport type { APIRequestContext } from '@playwright/test';"],
  ['async function uploadPhoto(request) {', 'async function uploadPhoto(request: APIRequestContext): Promise<string> {'],
  ['function setStatus(request, id, data) {', 'function setStatus(request: APIRequestContext, id: string, data: object) {'],
];
const FLOW_PY_HEAD = `from playwright.sync_api import APIRequestContext

ANNA = {"Authorization": "Bearer citizen-anna"}
OLGA = {"Authorization": "Bearer officer-olga"}
PHOTO = {"citizenId": "85041212345", "docType": "passport-photo", "format": "jpeg", "sizeBytes": 910000, "width": 1000, "height": 1000}


def upload_photo(api: APIRequestContext) -> str:
    """Anna uploads a fresh photo; returns its id (for example 'IMG-2042')."""
    response = api.post("/api/gov/images", headers=ANNA, data=PHOTO)
    assert response.status == 201
    return response.json()["id"]


def set_status(api: APIRequestContext, image_id: str, data: dict):
    """Officer Olga asks for a status change, e.g. set_status(api, image_id, {"status": "validated"})."""
    return api.patch(f"/api/gov/images/{image_id}/status", headers=OLGA, data=data)
`;

// ------------------------------------------------------------------ the project
module.exports = {
  id: 'gov-image-api',
  type: 'project',
  kindLabel: 'API service',
  level: 'Intermediate',
  title: 'GovImage',
  logo: 'icon:landmark',
  color: '#E8457C',
  langs: ['quiz', 'javascript', 'typescript', 'python', 'sql', 'mongodb'],
  blurb: 'Test a government REST API for ID and passport photos: validation, roles, privacy and a legal audit trail.',
  about: `**GovImage** is the national service where citizens upload the photos and document scans for their
ID card or passport, officers review them, and other agencies (such as the border police) read them.
It is an API without a user interface, so you test it the way API testers do: by reading the contract
and sending requests.

Because it handles personal data for a whole country, the stakes are high: a wrong status code is a bug,
but a citizen who can read a stranger's passport photo, or an approval that leaves no audit trace, is a
legal problem.

You will:
- **Plan:** read the agency's source documents (specification, OpenAPI contract, policies) with a four-step method, list the risks of a public-sector service (security, privacy, availability,
  legal audit) and agree on the test approach with entry and exit criteria
- **Design:** derive test cases with boundary values, a status-transition table and a role-by-endpoint
  authorization matrix
- **Execute:** write Playwright API tests in JavaScript, TypeScript or Python against the running API
  (they are graded against broken builds), then audit the PostgreSQL data and the MongoDB audit logs of the pilot
- **Report:** write security and privacy bug reports with the right severity and give a go or no-go
  recommendation for the public launch`,
  product: {
    name: 'GovImage',
    tagline: 'Secure photo and document intake for national ID cards and passports',
    platform: 'REST API (JSON over HTTPS), used by the citizen portal, officer desktops and partner agencies',
    description: `GovImage receives the photos and document scans that citizens submit for their **ID card** or **passport**.
The citizen portal uploads the image metadata, an **officer** validates and then approves or rejects it (with a reason),
and partner **agencies** such as the border police read approved images when they have a legal purpose.

Every request needs a **bearer token**; what you may do depends on your role. National ID numbers are
personal data, so responses show them **masked**. Every access is written to an **audit trail** that
inspectors and courts can rely on. The service went through a pilot in October; its data is in
PostgreSQL (citizens, applications, images) and MongoDB (processing events, audit logs).`,
    features: [
      'Upload validation: JPEG or PNG only, at most 2 MB, photos 600 to 1200 px wide and high',
      'Required fields: citizen national ID, document type, format, size and dimensions',
      'Status lifecycle: received, validated, then approved or rejected with a reason',
      'Bearer-token authentication with three roles: citizen, officer, agency',
      'Agencies must state a purpose for every read, during office hours (08:00 to 18:00)',
      'National ID masked in every response (only the last 4 digits visible)',
      'Audit trail of every upload, read and status change',
      'Rate limit of 600 requests per minute per token (429 with Retry-After)',
    ],
    userStories: [
      {
        as: 'a citizen', want: 'to upload my passport photo from home', so: 'I do not have to visit an office',
        acceptance: ['A valid JPEG or PNG photo is accepted with 201 and status received', 'An invalid file gets a clear error saying which rule it broke', 'I can read my own images, never anyone else\'s'],
      },
      {
        as: 'an officer', want: 'to validate, approve or reject photos', so: 'only compliant photos reach the printed document',
        acceptance: ['A photo must be validated before it can be approved', 'A rejection always carries a reason for the citizen', 'Every status change appears in the audit trail with my officer id'],
      },
      {
        as: 'a border police agent', want: 'to read an approved passport photo', so: 'I can verify a traveller\'s identity',
        acceptance: ['Every read states its legal purpose', 'Reads are allowed during office hours only', 'I never see the full national ID'],
      },
      {
        as: 'a data protection inspector', want: 'a complete audit trail', so: 'I can prove who accessed or changed personal data and why',
        acceptance: ['Every approval has a matching audit entry', 'Every agency read records its purpose'],
      },
    ],
  },
  data: { tables: ['citizens', 'applications', 'images'], collections: ['processing_events', 'audit_logs'] },
  docs,
  concepts: [
    { id: 'plan', title: 'Test planning', blurb: 'Read the source documents with a method, assess the risks of a government service, agree on the approach.' },
    { id: 'design', title: 'Test design', blurb: 'Boundary values, a status-transition table and an authorization matrix.' },
    { id: 'execute', title: 'Test execution', blurb: 'Playwright API tests against the running service, then SQL and MongoDB data audits.' },
    { id: 'report', title: 'Reporting', blurb: 'Security and privacy bug reports, test summary and go or no-go.' },
  ],
  exercises: [
    // ================================================================== PLAN
    step('plan', {
      id: 'read-the-spec', title: 'Read the Specification and the Contract', difficulty: 'easy',
      blurb: 'Learn a four-step method to turn government documents into clear rules, questions and test ideas.',
      instructions: `# Read the Specification and the Contract

Testing starts long before the first request: it starts with **reading**. GovImage comes with real documents
(open the **Documents** tab): a functional specification (FSD), an OpenAPI contract, a permission matrix, a data
protection policy, a security standard, audit requirements, a sequence diagram and a test data guideline.
Government documents are long and formal, so testers read them with a method:

| Step | What you do | Example on FSD rule 5.4 "The maximum file size is 2 MB." |
|---|---|---|
| 1. Skim | Mark actors, "shall" and "must", numbers, conditions and outcomes | Number: 2 MB. Outcome: refusal. |
| 2. Restate | Rewrite each rule as "When ..., the system must ..." | When a file is larger than 2 MB, the system must refuse it. |
| 3. Question | List what is ambiguous or missing, and the question for the analyst | Is 2 MB 2000000 or 2097152 bytes? Which error code? |
| 4. Test ideas | Derive positive, negative, boundary and security tests | 2097152 bytes accepted, 2097153 bytes refused with 413 |

**Why it matters:** a vague rule becomes a vague test, and two developers will build two different systems from it.
A question asked now costs one email; the same question found after launch costs a public incident.

Documents also answer each other. The FSD says "2 MB"; the OpenAPI contract says \`maximum: 2097152\`.
That resolves the ambiguity, but you still confirm with the analyst that both documents mean the same thing.

The contract in short:

| Method and path | Who | Success | Errors |
|---|---|---|---|
| \`POST /api/gov/images\` | citizen (own ID), officer | 201 Created, status \`received\` | 400, 401, 403, 413, 415, 422 |
| \`GET /api/gov/images/:id\` | citizen (own), officer, agency with \`X-Purpose\` | 200 OK | 400, 401, 403, 404 |
| \`PATCH /api/gov/images/:id/status\` | officer | 200 OK | 400, 401, 403, 404, 409 |
| \`GET /api/gov/images/:id/audit\` | officer | 200 OK | 401, 403, 404 |

| Code | Meaning in GovImage | Example |
|---|---|---|
| 201 | Image created | A valid 900 x 900 JPEG of 845000 bytes |
| 400 | Missing or malformed field | No \`docType\`; rejecting without a reason |
| 401 | No token or an invalid token | Forgot the \`Authorization\` header |
| 403 | Valid token, but not allowed | A citizen tries to approve a photo |
| 409 | Not allowed in the current status | Approving an image that is still \`received\` |
| 413 / 415 / 422 | Too large / wrong format / photo out of range | 2097153 bytes / a GIF / 1300 px wide |

## Your task
Apply the method to the excerpts shown in the questions.`,
      hints: [
        'A good restatement keeps the exact condition and outcome of the rule, and adds nothing the document does not say.',
        'An ambiguity is a place where two careful readers could build two different systems. Look at units, edges and scope.',
        'A test idea that comes from a contract checks something a client can observe: a status code, a field or a header.',
      ],
      questions: [
        {
          q: 'Step 1, skim: which of these are **actors** in FSD section 5? (select all that apply)',
          docTitle: 'FSD section 5 (excerpt)',
          doc: `**5.1** The System shall accept image submissions from a Citizen for their own record, or from a Registry Officer on behalf of a registered Citizen.

**5.7** A Registry Officer shall validate each RECEIVED image before it can be approved.`,
          options: ['Citizen', 'Registry Officer', 'JPEG', 'RECEIVED'],
          answer: [0, 1],
          why: 'Actors are the people or systems that act. JPEG is a format (a value) and RECEIVED is a status (an outcome).',
          hint: 'Actors are who does something, not what is sent or which state results.',
        },
        {
          q: 'Step 2, restate: which plain sentence says what rule 5.5 really means?',
          docTitle: 'FSD rule 5.5',
          doc: '**5.5** Photographs must be between 600 and 1200 pixels in width and height.',
          options: [
            'When any image is wider than 1200 px, the system must shrink it.',
            'When a photograph is narrower or lower than 600 px, or wider or higher than 1200 px, the system must refuse it.',
            'When a photograph is exactly 600 x 1200 px, the system must refuse it.',
            'When the width is between 600 and 1200 px, the height does not matter.',
          ],
          answer: 1,
          why: 'It keeps the condition (a photograph outside the range in either dimension) and the outcome (refusal) without inventing behaviour like resizing.',
          hint: 'The rule speaks about photographs, both dimensions and a range. Which option invents nothing?',
        },
        {
          q: 'Step 3, question: what is ambiguous in rule 5.5, and what would you ask the analyst?',
          docTitle: 'FSD rule 5.5',
          doc: '**5.5** Photographs must be between 600 and 1200 pixels in width and height.',
          options: [
            'Nothing, the rule is complete',
            'Are 600 and 1200 themselves allowed, and does the rule also apply to document scans?',
            'Which programming language checks the pixels?',
            'Why does the Directorate need photographs at all?',
          ],
          answer: 1,
          why: '"Between" can include or exclude the edges, and "photographs" leaves scans unclear. Both change the expected result of a test. (Answer from the analyst: edges included, scans exempt.)',
          hint: 'Look for a word that two readers could interpret differently, and for a document type the rule does not mention.',
        },
        {
          q: 'Step 3 across documents: the FSD and the contract seem to disagree. What should you do?',
          docTitle: 'FSD 5.4 and OpenAPI ImageUpload',
          doc: `FSD **5.4** The maximum file size is 2 MB.

\`\`\`yaml
sizeBytes: { type: integer, minimum: 1, maximum: 2097152 }
\`\`\``,
          options: [
            'Use 2000000 because 2 MB means two million bytes',
            'Pick whichever number is easier to test',
            'Note that 2 MB could mean 2000000 or 2097152, confirm with the analyst that 2097152 is meant, and test 2097152 accepted and 2097153 refused',
            'Ignore the contract, the FSD is the higher document',
          ],
          answer: 2,
          why: 'The contract gives the precise number, but a tester confirms that both documents agree before writing boundary tests on it.',
          hint: 'Do not guess: which option asks and then tests the exact boundary?',
        },
        {
          q: 'Step 4, test ideas: which test does this contract excerpt lead to?',
          docTitle: 'OpenAPI: GET /api/gov/images/{id}',
          doc: `\`\`\`yaml
get:
  parameters:
    - { name: X-Purpose, in: header, required: false, description: Required for the agency role }
  responses: { '200': {}, '400': {}, '401': {}, '403': {}, '404': {} }
\`\`\``,
          options: [
            'A citizen reads an image without X-Purpose: 400',
            'The agency reads IMG-1001 without X-Purpose: 400; with X-Purpose: 200',
            'The agency reads IMG-1001 without a token: 200',
            'No test is needed because the header is optional',
          ],
          answer: 1,
          why: 'The description makes the header mandatory for agencies (note the misleading "required: false", worth raising with the analyst), so both the negative and the positive case are tested.',
          hint: 'Read the description of the header, not only the "required" flag.',
        },
      ],
    }, {
      section: 'Requirements and open questions',
      md: `GovImage REST API, version 1.3 from the October pilot, running on the test environment.

| Endpoint | Roles | Success |
|---|---|---|
| POST /api/gov/images | citizen (own ID), officer | 201, status received |
| GET /api/gov/images/:id | citizen (own), officer, agency with X-Purpose | 200 |
| PATCH /api/gov/images/:id/status | officer | 200 |
| GET /api/gov/images/:id/audit | officer | 200 |

Key rules: JPEG or PNG, at most 2097152 bytes, photos 600 to 1200 px, lifecycle received to validated to approved or rejected (with a reason), national ID masked, every access audited.

**Questions for the analyst (with answers so far):**
- FSD 5.4: is 2 MB 2000000 or 2097152 bytes? Contract says 2097152; confirmed.
- FSD 5.5: are 600 and 1200 included, and do scans count? Both included; scans exempt.
- Contract: X-Purpose is "required: false" but required for agencies. Fix the contract.
- Policy P-5: office hours in which time zone, and is 18:00 allowed? Open.
- Sequence diagram: what happens when the notification service is down? Open.`,
    }),

    step('plan', {
      id: 'scope-and-risks', title: 'Scope and Risks of a Government Service', difficulty: 'medium',
      blurb: 'Decide what to test first by asking what would hurt citizens most.',
      instructions: `# Scope and Risks of a Government Service

You can never test everything, so testers use **risk-based testing**: list what could go wrong, rate how likely
and how harmful it is, and spend most effort on the top of the list.

**Why it matters here:** a shop that shows a wrong price loses some money. A government service that leaks
passport photos breaks the law, harms citizens and makes headlines. The risk list looks different:

| Risk area | Example of what could go wrong | Impact |
|---|---|---|
| Security (access control) | Ben reads Anna's passport photo by changing the id in the URL | Very high |
| Privacy (PII) | Responses contain the full national ID | Very high |
| Legal audit | An approval leaves no audit entry, so nobody can prove who approved it | Very high |
| Data validation | A 5 MB or 1300 px photo gets approved and fails at the card printer | High |
| Availability | The API slows down on the first day of the new passport law | High |
| Usability of errors | An error message is unclear | Medium |

A concrete example of the top risk: \`GET /api/gov/images/IMG-1001\` belongs to Anna. If Ben's token gets a \`200\`
instead of a \`403\`, any citizen can download any other citizen's photo just by counting ids. This is called
**BOLA** (Broken Object Level Authorization), number one in the OWASP API Security Top 10.

**Scope** says what you test and what you do not:

| In scope | Out of scope |
|---|---|
| The GovImage API: upload rules, lifecycle, roles, masking, audit, rate limit | The citizen portal user interface |
| The pilot data in PostgreSQL and MongoDB | Printing of the physical card |
| | The identity provider that issues the tokens |

Test data matters too: never use real national IDs of real people. Use **synthetic** test citizens.

## Your task
Answer the questions to agree on scope and risks.`,
      hints: [
        'Rank by harm to citizens and the law, not by how annoying the bug is for developers.',
        'Out of scope means "owned by another team or another project", not "unimportant".',
        'Think about what an inspector or a court needs after something went wrong.',
      ],
      questions: [
        {
          q: 'Which risk should get the **most** testing effort?',
          options: ['An error message has a typo', 'A citizen can read another citizen\'s photo by changing the image id', 'The API answers in 300 ms instead of 200 ms on a quiet day', 'The `createdAt` field uses UTC instead of local time'],
          answer: 1,
          why: 'Broken object-level authorization exposes personal data of every citizen. It has the highest impact and is easy to exploit.',
          hint: 'Which one would harm the most people and break the law?',
        },
        {
          q: 'Which of these are **in scope** for the GovImage API test project? (select all that apply)',
          options: ['Upload validation rules (format, size, dimensions)', 'Which role may call which endpoint', 'The audit trail of reads and status changes', 'The colours of the citizen portal\'s upload button'],
          answer: [0, 1, 2],
          why: 'The project tests the API and its data. The portal user interface is a different product with its own test project.',
          hint: 'The product under test is an API. Which item is about a screen?',
        },
        {
          q: 'Why is the **audit trail** a legal requirement and not just a nice-to-have log?',
          options: ['It makes the API faster', 'It proves who accessed or changed personal data, when and why, which inspectors and courts rely on', 'It replaces the need for access control', 'It is only needed for debugging'],
          answer: 1,
          why: 'Data protection law and public-sector rules require accountability: without a reliable trail, misuse cannot be detected or proven.',
          hint: 'Think about an investigation after a data leak.',
        },
        {
          q: 'Read policy P-5 with the method. Which question would you send to the analyst?',
          docTitle: 'Data Protection Policy, P-5',
          doc: '**P-5 Purpose limitation.** A Partner Agency must state the legal purpose of every access. Access by a Partner Agency is permitted during the office hours of the Directorate (08:00 to 18:00) only.',
          options: [
            'Should agencies be allowed at all?',
            'Which time zone are the office hours in, and is an access at exactly 18:00 still allowed?',
            'Can the purpose be written in capital letters?',
            'None, the rule is precise',
          ],
          answer: 1,
          why: 'The boundary (18:00 included or not) and the clock (local or UTC) both change the expected result of a test at the edges. (Answer: UTC, from 08:00 up to but not including 18:00.)',
          hint: 'Look at the numbers in the rule: what do you need to know to test them at the edges?',
        },
        {
          q: 'Which test data is acceptable for this project?',
          docTitle: 'Test Data Guideline, TD-1 and TD-2',
          doc: `**TD-1** Only synthetic citizens may be used in test environments. Copies of production data are not permitted.

**TD-2** Use the published synthetic identities of annex B: Anna Novak (85041212345), Ben Okafor (90111554321), Carla Diaz (77030398765).`,
          options: ['A copy of the production database with real citizens', 'Your own passport photo and national ID', 'Synthetic test citizens with made-up national IDs, like Anna Novak 85041212345', 'National IDs found on the internet'],
          answer: 2,
          why: 'Real personal data must not be used for testing without a legal basis. Synthetic data gives the same coverage without the risk.',
          hint: 'Which option contains no real person\'s data?',
        },
      ],
    }, {
      section: 'Scope and risks',
      md: `**In scope:** the GovImage API (upload validation, status lifecycle, roles and authorization, national ID masking, audit trail, rate limit) and the October pilot data in PostgreSQL and MongoDB.

**Out of scope:** the citizen portal user interface, card printing, the identity provider that issues tokens.

| Risk | Impact | Likelihood | Priority |
|---|---|---|---|
| A citizen reads another citizen's image (BOLA) | Very high | Medium | 1 |
| Full national ID in responses or logs | Very high | Medium | 1 |
| Approvals or agency reads without audit entry or purpose | Very high | Medium | 1 |
| Invalid photos approved (size, format, dimensions) | High | Medium | 2 |
| Slow or unavailable API at peak demand | High | Low | 2 |

Test data: synthetic test citizens only.`,
    }),

    step('plan', {
      id: 'approach-and-criteria', title: 'Test Approach and Entry and Exit Criteria', difficulty: 'medium',
      blurb: 'Choose the test types for an API and agree when testing may start and when it is done.',
      instructions: `# Test Approach and Entry and Exit Criteria

The **test approach** says *how* you will test: which test types, which tools, which data. For an API the usual
mix is:

| Test type | Question it answers | GovImage example |
|---|---|---|
| Contract | Do codes, fields and headers match the spec? | Upload answers 201 with \`id\`, \`status\` and a \`Location\` header |
| Functional | Do the business rules work? | received, then validated, then approved |
| Negative | Is wrong input rejected correctly? | A GIF gets 415, a 2097153-byte file gets 413 |
| Security | Can only the right people do the right things? | No token gets 401; a citizen approving gets 403 |
| Privacy | Is personal data protected? | \`citizenId\` is \`*******2345\` in every response |
| Performance | Is it fast and protected under load? | p95 under 500 ms at expected load; 429 after 600 requests per minute |
| Data audit | Is the stored data consistent with the rules? | No approved image above 2 MB in the database |

**Entry criteria** say when testing can start, **exit criteria** when it is done. Agree on them up front,
so "done" is not decided by how tired the team is.

| Entry criteria (before) | Exit criteria (after) |
|---|---|
| Build deployed to the test environment | All High priority test cases executed |
| Test tokens for every role available | No open Critical bug, every Major bug has an agreed plan |
| API contract reviewed and frozen | Audit and privacy checks passed |
| Synthetic test data loaded | Test summary report delivered |

## Your task
Answer the questions to complete the approach.`,
      hints: [
        'A test that sends no token is checking who may get in: which type is that?',
        'Entry criteria are things you need *before* you can test, not results of testing.',
        'For performance, look for something measurable with a threshold.',
      ],
      questions: [
        {
          q: 'A test sends `GET /api/gov/images/IMG-1001` **without** a token and expects 401. Which test type is it mainly?',
          options: ['Performance', 'Security (a negative test of authentication)', 'Usability', 'Data audit'],
          answer: 1,
          why: 'It checks that the API refuses anonymous access: a security test, written as a negative test.',
          hint: 'What is the test protecting against?',
        },
        {
          q: 'Which of these are good **entry** criteria? (select all that apply)',
          options: ['The build is deployed to the test environment', 'Test tokens exist for citizen, officer and agency', 'The API contract is reviewed and frozen', 'All bugs are fixed'],
          answer: [0, 1, 2],
          why: 'Entry criteria are preconditions for testing. "All bugs are fixed" can only be known after testing, so it is an exit topic.',
          hint: 'Which option could only be true once testing has happened?',
        },
        {
          q: 'Which is the best **exit** criterion for a public-sector launch?',
          options: ['The team has tested for two weeks', 'All High priority test cases executed, no open Critical bug, privacy and audit checks passed', 'At least 100 test cases exist', 'The developers say it works'],
          answer: 1,
          why: 'A good exit criterion is measurable and tied to risk: coverage of the important cases plus no open blocking bugs.',
          hint: 'Pick the one you could check objectively, and that covers the top risks.',
        },
        {
          q: 'The security standard says "each client". Which question about it would you ask before writing the rate-limit test?',
          docTitle: 'Security standard GAS-2, API4',
          doc: '**API4 Unrestricted Resource Consumption.** Each client is limited to 600 requests per minute. Excess requests are answered with 429 and a Retry-After header.',
          options: [
            'Is a "client" one token, one user or one IP address?',
            'Why 600 and not 1000?',
            'Can we switch the limit off in production?',
            'Is 429 a real HTTP status code?',
          ],
          answer: 0,
          why: 'The test sends 601 requests "from one client": you cannot write it until you know what one client is. (Answer: per bearer token.)',
          hint: 'Which word must be defined before you can send "too many requests from one client"?',
        },
        {
          q: 'Which performance check makes sense for GovImage?',
          docTitle: 'Security standard GAS-2, API4',
          doc: '**API4** Each client is limited to 600 requests per minute. Excess requests are answered with 429 and a Retry-After header.',
          options: ['The API never returns an error', 'p95 response time under 500 ms at the expected load, and 429 with Retry-After when one token sends more than 600 requests per minute', 'The server uses less than 1 GB of disk', 'The upload button appears in under 1 second'],
          answer: 1,
          why: 'It is measurable, uses realistic load and also checks the rate limit that protects the service from abuse.',
          hint: 'Look for a threshold you can measure on the API, plus the rate limit from the contract.',
        },
      ],
    }, {
      section: 'Approach and criteria',
      md: `**Test types:** contract, functional, negative, security (authentication and authorization), privacy (masking), data audit (PostgreSQL and MongoDB), performance (p95 under 500 ms, 429 after 600 requests per minute per token).

**Tools:** Playwright API tests (JavaScript, TypeScript or Python) run against the correct build and against broken builds; SQL and MongoDB queries for the data audit.

**Entry criteria:** build deployed, tokens for every role, contract frozen, synthetic data loaded.

**Exit criteria:** all High priority test cases executed, no open Critical bug, every Major bug has an agreed plan, privacy and audit checks passed, summary report delivered.`,
    }),

    // ================================================================== DESIGN
    step('design', {
      id: 'upload-boundaries', title: 'Boundary Values for Uploads', difficulty: 'medium',
      blurb: 'Turn the size, format and dimension rules into sharp test cases.',
      instructions: `# Boundary Values for Uploads

Bugs love edges. A developer writes \`size >= max\` instead of \`size > max\`, or \`1200\` instead of \`1201\`,
and only a value exactly on the edge notices. Two techniques help:

- **Equivalence partitioning:** split the inputs into groups that should behave the same, and test one value per group.
- **Boundary value analysis:** test the values right on and right next to each edge.

For GovImage:

| Rule | Valid partition | Invalid partitions | Boundary values to test |
|---|---|---|---|
| Size (max 2 MB) | 1 to 2097152 bytes | 0 or less (400), above 2097152 (413) | 2097152 accepted, 2097153 rejected |
| Photo width and height | 600 to 1200 px | below 600, above 1200 (422) | 599, 600, 1200, 1201 |
| Format | jpeg, png | gif, bmp, anything else (415) | one of each |
| Required fields | all six present | any one missing (400) | each field missing once |

The size and dimension rules only apply as written: scans (\`document-scan\`) have **no** pixel rule, only the
size and format rules. A 2480 x 3508 px scan is normal.

A concrete example: \`{ docType: 'passport-photo', format: 'jpeg', sizeBytes: 2097152, width: 1200, height: 600 }\`
sits on three boundaries at once and must still be accepted with 201. If it is rejected, one of the comparisons
is off by one.

## Your task
Answer the questions. The test cases you design here are added to the test-case board.`,
      hints: [
        'Two-value boundary analysis tests the last valid value and the first invalid value on each side.',
        'Read the rule for scans again: which rules apply to them?',
        'If the code says `>=`, which value is wrongly rejected?',
      ],
      questions: [
        {
          q: 'Which pair of sizes tests the **upper boundary** of the 2 MB rule?',
          options: ['1000000 and 3000000', '2097152 and 2097153', '2000000 and 2100000', '0 and 5242880'],
          answer: 1,
          why: '2097152 is the last valid value and 2097153 the first invalid one. Values far from the edge would not catch an off-by-one bug.',
          hint: 'Look for the last allowed value and the first forbidden one.',
        },
        {
          q: 'Which set is the best minimal set of **width** values for a photo?',
          options: ['599, 600, 1200, 1201', '600 and 1200', '1, 900, 5000', '0, 599, 1201, 9999'],
          answer: 0,
          why: 'Both edges, each with the last valid and the first invalid value. Only valid values (600 and 1200) cannot show that the invalid side is rejected.',
          hint: 'You need both sides of both edges.',
        },
        {
          q: 'A citizen uploads a `document-scan`, PNG, 1800000 bytes, 2480 x 3508 px. What is expected?',
          options: ['422, too many pixels', '201, scans have no pixel rule and the size and format are valid', '413, the file is too large', '415, scans must be JPEG'],
          answer: 1,
          why: 'The pixel rule applies to photos only. 1800000 bytes is below 2097152 and PNG is allowed, so the scan is accepted.',
          hint: 'Check each rule: does it apply to scans, and is the value inside the limit?',
        },
        {
          q: 'A developer wrote `if (sizeBytes >= 2097152) reject`. Which test case catches this bug?',
          options: ['A file of 845000 bytes is accepted', 'A file of exactly 2097152 bytes is accepted', 'A file of 5000000 bytes is rejected', 'A GIF is rejected'],
          answer: 1,
          why: 'With `>=` the file of exactly 2 MB is rejected although it is valid. Only the on-the-boundary test notices.',
          hint: 'Which value is treated differently by `>` and `>=`?',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-01', title: 'Photo at the limits (2097152 bytes, 1200 x 600 px, JPEG) is accepted with 201 and status received', priority: 'High', type: 'Boundary' },
        { id: 'TC-02', title: 'File of 2097153 bytes is rejected with 413', priority: 'High', type: 'Boundary' },
        { id: 'TC-03', title: 'Photo 1201 px wide or 599 px high is rejected with 422', priority: 'High', type: 'Boundary' },
        { id: 'TC-04', title: 'GIF upload is rejected with 415', priority: 'Medium', type: 'Negative' },
        { id: 'TC-05', title: 'Upload without docType is rejected with 400 naming the field', priority: 'Medium', type: 'Negative' },
        { id: 'TC-06', title: 'Data: every approved image meets the size, format and photo dimension rules', priority: 'High', type: 'Data audit' },
        { id: 'TC-07', title: 'Data: every image belongs to a citizen in the register', priority: 'High', type: 'Data audit' },
      ],
    }),

    step('design', {
      id: 'status-transitions', title: 'Status-Transition Table', difficulty: 'medium',
      blurb: 'List every allowed and forbidden move in the image lifecycle.',
      instructions: `# Status-Transition Table

Many bugs are not about values but about **order**: doing things in a sequence the business never allowed.
**State transition testing** draws the states, lists every possible move, and tests both the allowed moves and
the forbidden ones.

The GovImage lifecycle: an image starts as **received**. An officer **validates** it (or rejects it straight away
if it is obviously wrong). A validated image is **approved** or **rejected**. Approved and rejected are final.

| From \\ To | validated | approved | rejected |
|---|---|---|---|
| received | allowed | **forbidden (409)** | allowed, reason required |
| validated | forbidden (409) | allowed | allowed, reason required |
| approved | forbidden (409) | forbidden (409) | forbidden (409) |
| rejected | forbidden (409) | forbidden (409) | forbidden (409) |

The most dangerous forbidden move is **received to approved**: it skips the validation step, so a photo nobody checked
could end up on a passport.

Every allowed move must also leave a trace: the audit trail gets an entry like
\`{ actor: 'OFF-7', role: 'officer', action: 'status-change', from: 'validated', to: 'approved' }\`.

A concrete example: \`PATCH /api/gov/images/IMG-2042/status\` with \`{ status: 'approved' }\` on a received image must
answer **409** and leave the status unchanged.

## Your task
Answer the questions about the table. Your test cases are added to the board.`,
      hints: [
        'Count the "allowed" cells in the table.',
        'Final states accept no further change.',
        'An audit trail records actions, not secrets.',
      ],
      questions: [
        {
          q: 'How many **allowed** transitions does the lifecycle have?',
          options: ['2', '3', '4', '6'],
          answer: 2,
          why: 'received to validated, received to rejected, validated to approved and validated to rejected: 4 allowed moves. All other cells are forbidden.',
          hint: 'Count the cells in the table that say "allowed".',
        },
        {
          q: 'Which forbidden transition is the **most important** to test?',
          options: ['rejected to validated', 'received to approved, because it skips the validation step', 'approved to rejected', 'validated to validated'],
          answer: 1,
          why: 'Skipping validation means an unchecked photo can be approved and printed. That is the highest-impact forbidden move.',
          hint: 'Which move would let an unchecked photo onto a passport?',
        },
        {
          q: 'An **approved** image receives `PATCH .../status` with `{ status: "rejected", reason: "Wrong person" }`. What is expected?',
          options: ['200, a reason was given', '409, approved is a final state', '400, the reason is too short', '403, officers cannot reject'],
          answer: 1,
          why: 'Approved is final. A conflict with the current state is a 409, whatever the body says.',
          hint: 'Look at the "approved" row of the table.',
        },
        {
          q: 'Read the sequence diagram. What is **missing** that you would ask the analyst about?',
          docTitle: 'Sequence: review and notification (last steps)',
          doc: `\`\`\`text
Officer Desk -> GovImage API         : PATCH /status APPROVED
GovImage API -> Audit Log            : append "status-change"
GovImage API -> Notification Service : notify citizen (approved)
\`\`\``,
          options: [
            'Which colour the notification has',
            'What happens if the Notification Service is down: is the approval kept and the notification retried, or is the approval undone?',
            'Why the officer uses a desk',
            'Nothing, every step has an arrow',
          ],
          answer: 1,
          why: 'Diagrams usually show only the happy path. The failure of a downstream service needs an agreed behaviour before you can test it.',
          hint: 'Diagrams show what happens when everything works. What if one box does not answer?',
        },
        {
          q: 'After an image goes received, validated, approved, what must its audit trail contain? (select all that apply)',
          docTitle: 'Audit requirements AUD-1, AUD-2, AUD-4',
          doc: `**AUD-1** Every upload, read, status change and audit-trail read shall be recorded with: timestamp (UTC), actor id, actor role, action and image id.

**AUD-2** A status change shall additionally record the previous status, the new status and, for rejections, the reason.

**AUD-4** Audit entries shall not contain the full national identification number.`,
          options: ['An upload entry', 'A status-change entry to validated', 'A status-change entry to approved, with the officer id', 'The citizen\'s full national ID'],
          answer: [0, 1, 2],
          why: 'The trail records each action and who did it. Copying the full national ID into logs would spread personal data for no reason.',
          hint: 'The audit trail records actions and actors. Which option is personal data that does not belong there?',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-08', title: 'received to validated to approved succeeds with 200 at each step', priority: 'High', type: 'Functional' },
        { id: 'TC-09', title: 'received to approved (skipping validation) is refused with 409', priority: 'High', type: 'State transition' },
        { id: 'TC-10', title: 'Rejecting without a reason gives 400; with a reason gives 200 and stores it', priority: 'Medium', type: 'Negative' },
        { id: 'TC-11', title: 'Every status change appears in the audit trail with the officer id', priority: 'High', type: 'Audit' },
        { id: 'TC-12', title: 'Data: every approval in processing_events has a matching audit entry', priority: 'High', type: 'Data audit' },
      ],
    }),

    step('design', {
      id: 'access-matrix', title: 'Role by Endpoint Authorization Matrix', difficulty: 'medium',
      blurb: 'Write down who may call what, and test the forbidden cells too.',
      instructions: `# Role by Endpoint Authorization Matrix

Authorization bugs hide in the cells nobody thought about. An **authorization matrix** lists every role against
every endpoint and the expected answer. Testers then pick test cases from it, especially the **forbidden** cells,
because the happy cells are already tested by everyone who uses the API.

| Endpoint | No token | citizen | officer | agency |
|---|---|---|---|---|
| \`POST /images\` | 401 | 201 for own ID, 403 for others | 201 | 403 |
| \`GET /images/:id\` | 401 | 200 own image, 403 others | 200 | 200 with X-Purpose, 400 without |
| \`PATCH /images/:id/status\` | 401 | 403 | 200 or 409 | 403 |
| \`GET /images/:id/audit\` | 401 | 403 | 200 | 403 |

Two terms to know:
- **401 Unauthorized** really means "unauthenticated": who are you? (no token or a bad token)
- **403 Forbidden** means "I know who you are, but you may not do this".

Privacy is part of the same check: even when a read is allowed, the response must only show
\`citizenId: '*******2345'\`, never \`85041212345\`.

A concrete example: Ben (token \`citizen-ben\`) asks for \`GET /api/gov/images/IMG-1001\`, which is Anna's photo.
The token is valid, so not 401; Ben is not the owner, so **403**.

## Your task
Answer the questions about the matrix. Your test cases are added to the board.`,
      hints: [
        'First ask: is the token valid? Then: is this role allowed for this endpoint and this image?',
        'Masking keeps the last 4 digits visible.',
        'Look at the citizen and agency columns for the 403 cells.',
      ],
      questions: [
        {
          q: 'Ben (citizen) calls `GET /api/gov/images/IMG-1001`, which is Anna\'s photo. What is expected?',
          options: ['200, citizens may read images', '401, Ben\'s token is invalid', '403, Ben is not the owner', '404, the image does not exist'],
          answer: 2,
          why: 'Ben is authenticated, so not 401, but object-level authorization forbids reading another citizen\'s image: 403.',
          hint: 'Is the token valid? Is Ben allowed to see this particular image?',
        },
        {
          q: 'What must the `citizenId` field contain in a response about Anna\'s image (national ID 85041212345)?',
          options: ['85041212345', '*******2345', '8504*******', 'null'],
          answer: 1,
          why: 'Only the last 4 digits stay visible, enough for a person to recognise their own record without exposing the number.',
          hint: 'The contract says which part of the number stays visible.',
        },
        {
          q: 'Read the permission matrix. Which question is it **missing** an answer to?',
          docTitle: 'Role and Permission Matrix, annex C (excerpt)',
          doc: `| Action | Citizen | Registry Officer | Partner Agency |
|---|---|---|---|
| Read image | Own images only | All images | Yes (1) |

(1) A Partner Agency may read images for a stated legal purpose only.`,
          options: [
            'May an agency read images that are not yet approved (received, validated or rejected)?',
            'May an officer read all images?',
            'May a citizen read their own images?',
            'Does an agency need a purpose?',
          ],
          answer: 0,
          why: 'The other three are answered in the excerpt. "Yes (1)" says nothing about the status of the image, and a border agent reading an unchecked or rejected photo may be a privacy problem.',
          hint: 'Three options are answered by the matrix itself. Which one is not?',
        },
        {
          q: 'Select every request that must answer **403**. (select all that apply)',
          options: ['The agency uploads an image', 'A citizen changes the status of their own image', 'The officer reads an audit trail', 'A citizen reads an audit trail'],
          answer: [0, 1, 3],
          why: 'Agencies cannot upload, citizens cannot change statuses or read audit trails. Reading the audit trail is exactly the officer\'s job.',
          hint: 'Find each request in the matrix. Only one of them is allowed.',
        },
        {
          q: 'Why should testers spend effort on the **forbidden** cells of the matrix?',
          options: ['They are easier to automate', 'Normal use already exercises the allowed cells; forbidden cells are only tried by attackers, so bugs there stay hidden', 'Forbidden cells are faster to run', 'Developers ask for it'],
          answer: 1,
          why: 'If nobody tests the forbidden cells, the first person to try them is often an attacker.',
          hint: 'Who else, apart from testers, would try a forbidden request?',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-13', title: 'Requests without a token or with an invalid token get 401', priority: 'High', type: 'Security' },
        { id: 'TC-14', title: 'A citizen cannot read another citizen\'s image (403)', priority: 'High', type: 'Security' },
        { id: 'TC-15', title: 'A citizen cannot change the status of an image (403)', priority: 'High', type: 'Security' },
        { id: 'TC-16', title: 'The national ID is masked in every response', priority: 'High', type: 'Privacy' },
        { id: 'TC-17', title: 'Data: every agency read has a purpose and happens in office hours', priority: 'High', type: 'Data audit' },
      ],
    }),

    // ================================================================== EXECUTE
    api({
      id: 'upload-api-tests', title: 'API Tests: Upload Validation', difficulty: 'medium',
      blurb: 'Automate the boundary test cases for POST /api/gov/images with Playwright.',
      instructions: `# API Tests: Upload Validation

Time to run your design against the real service. Playwright is not only a browser tool: its \`request\` fixture
sends HTTP requests directly, which makes API tests fast and precise.

\`\`\`js
test('a valid photo is created', async ({ request }) => {
  const response = await request.post('/api/gov/images', {
    headers: { Authorization: 'Bearer citizen-anna' },
    data: { citizenId: '85041212345', docType: 'passport-photo', format: 'jpeg', sizeBytes: 845000, width: 900, height: 900 },
  });
  expect(response.status()).toBe(201);
  const image = await response.json();
  expect(image.status).toBe('received');
});
\`\`\`

Good API tests check the **exact status code**, not just "it failed". \`400\`, \`413\`, \`415\` and \`422\` all mean
"rejected", but each one tells the client *why*, and the portal shows a different message for each.

| Test case | Request | Expected |
|---|---|---|
| TC-01 | 2097152 bytes, 1200 x 600 px, jpeg | 201, \`status\` received, an \`id\` starting with \`IMG-\` |
| TC-02 | 2097153 bytes | 413 |
| TC-03 | width 1201, and separately height 599 | 422 |
| TC-04 | format \`gif\` | 415 |
| TC-05 | no \`docType\` | 400 and \`field\` is \`docType\` |

## Your task
Complete the five tests in the editor, one per test case above. Every test must pass on the correct API,
and together they must catch every broken build.`,
      hints: [
        'Copy the valid photo and change one field per test: `{ ...VALID_PHOTO, sizeBytes: 2097153 }` (Python: `{**VALID_PHOTO, "sizeBytes": 2097153}`).',
        'Check the exact code with `expect(response.status()).toBe(413)` (Python: `assert response.status == 413`). For TC-01 the success code is 201, not 200.',
        'For TC-05 build the body without docType, then check both the status 400 and `(await response.json()).field` (Python: `response.json()["field"]`).',
      ],
      variants: ['gov-size-bug', 'gov-dimension-bug', 'gov-format-bug', 'gov-created-bug', 'gov-required-bug'],
      starter: {
        javascript: `${UPLOAD_JS_HEAD}
test('TC-01 a photo at the limits is accepted with 201', async ({ request }) => {
  const response = await request.post('/api/gov/images', {
    headers: ANNA,
    data: { ...VALID_PHOTO, sizeBytes: 2097152, width: 1200, height: 600 },
  });
  // TODO: expect status 201, status 'received' and an id that starts with 'IMG-'
});

test('TC-02 a file of 2 MB + 1 byte is rejected with 413', async ({ request }) => {
  // TODO
});

test('TC-03 photos outside 600 to 1200 px are rejected with 422', async ({ request }) => {
  // TODO: width 1201, then height 599
});

test('TC-04 a GIF is rejected with 415', async ({ request }) => {
  // TODO
});

test('TC-05 a missing docType is rejected with 400', async ({ request }) => {
  // TODO: send every field except docType
});
`,
        python: `${UPLOAD_PY_HEAD}

def test_tc01_a_photo_at_the_limits_is_accepted_with_201(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/gov/images", headers=ANNA,
                                        data={**VALID_PHOTO, "sizeBytes": 2097152, "width": 1200, "height": 600})
    # TODO: assert status 201, status "received" and an id that starts with "IMG-"


def test_tc02_a_file_of_2_mb_plus_1_byte_is_rejected_with_413(api_request_context: APIRequestContext):
    # TODO
    pass


def test_tc03_photos_outside_600_to_1200_px_are_rejected_with_422(api_request_context: APIRequestContext):
    # TODO: width 1201, then height 599
    pass


def test_tc04_a_gif_is_rejected_with_415(api_request_context: APIRequestContext):
    # TODO
    pass


def test_tc05_a_missing_doc_type_is_rejected_with_400(api_request_context: APIRequestContext):
    # TODO: send every field except docType
    pass
`,
      },
      solution: {
        javascript: `${UPLOAD_JS_HEAD}
test('TC-01 a photo at the limits is accepted with 201', async ({ request }) => {
  const response = await request.post('/api/gov/images', {
    headers: ANNA,
    data: { ...VALID_PHOTO, sizeBytes: 2097152, width: 1200, height: 600 },
  });
  expect(response.status()).toBe(201);
  const image = await response.json();
  expect(image.status).toBe('received');
  expect(image.id).toMatch(/^IMG-/);
  expect(image.sizeBytes).toBe(2097152);
});

test('TC-02 a file of 2 MB + 1 byte is rejected with 413', async ({ request }) => {
  const response = await request.post('/api/gov/images', { headers: ANNA, data: { ...VALID_PHOTO, sizeBytes: 2097153 } });
  expect(response.status()).toBe(413);
});

test('TC-03 photos outside 600 to 1200 px are rejected with 422', async ({ request }) => {
  const tooWide = await request.post('/api/gov/images', { headers: ANNA, data: { ...VALID_PHOTO, width: 1201 } });
  expect(tooWide.status()).toBe(422);
  const tooLow = await request.post('/api/gov/images', { headers: ANNA, data: { ...VALID_PHOTO, height: 599 } });
  expect(tooLow.status()).toBe(422);
});

test('TC-04 a GIF is rejected with 415', async ({ request }) => {
  const response = await request.post('/api/gov/images', { headers: ANNA, data: { ...VALID_PHOTO, format: 'gif' } });
  expect(response.status()).toBe(415);
});

test('TC-05 a missing docType is rejected with 400', async ({ request }) => {
  const response = await request.post('/api/gov/images', {
    headers: ANNA,
    data: { citizenId: '85041212345', format: 'jpeg', sizeBytes: 845000, width: 900, height: 900 },
  });
  expect(response.status()).toBe(400);
  const error = await response.json();
  expect(error.field).toBe('docType');
});
`,
        python: `${UPLOAD_PY_HEAD}

def test_tc01_a_photo_at_the_limits_is_accepted_with_201(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/gov/images", headers=ANNA,
                                        data={**VALID_PHOTO, "sizeBytes": 2097152, "width": 1200, "height": 600})
    assert response.status == 201
    image = response.json()
    assert image["status"] == "received"
    assert image["id"].startswith("IMG-")
    assert image["sizeBytes"] == 2097152


def test_tc02_a_file_of_2_mb_plus_1_byte_is_rejected_with_413(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/gov/images", headers=ANNA, data={**VALID_PHOTO, "sizeBytes": 2097153})
    assert response.status == 413


def test_tc03_photos_outside_600_to_1200_px_are_rejected_with_422(api_request_context: APIRequestContext):
    too_wide = api_request_context.post("/api/gov/images", headers=ANNA, data={**VALID_PHOTO, "width": 1201})
    assert too_wide.status == 422
    too_low = api_request_context.post("/api/gov/images", headers=ANNA, data={**VALID_PHOTO, "height": 599})
    assert too_low.status == 422


def test_tc04_a_gif_is_rejected_with_415(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/gov/images", headers=ANNA, data={**VALID_PHOTO, "format": "gif"})
    assert response.status == 415


def test_tc05_a_missing_doc_type_is_rejected_with_400(api_request_context: APIRequestContext):
    body = {"citizenId": "85041212345", "format": "jpeg", "sizeBytes": 845000, "width": 900, "height": 900}
    response = api_request_context.post("/api/gov/images", headers=ANNA, data=body)
    assert response.status == 400
    assert response.json()["field"] == "docType"
`,
      },
      artifact: {
        results: [
          { id: 'TC-01', status: 'pass' }, { id: 'TC-02', status: 'pass' }, { id: 'TC-03', status: 'pass' },
          { id: 'TC-04', status: 'pass' }, { id: 'TC-05', status: 'pass' },
        ],
      },
    }),

    api({
      id: 'access-api-tests', title: 'API Tests: Access Control and Privacy', difficulty: 'hard',
      blurb: 'Prove that tokens, roles, ownership and masking protect citizens\' data.',
      instructions: `# API Tests: Access Control and Privacy

Security tests are ordinary API tests with an attacker's mindset: send the request someone *should not* be able to
send, and check that the API refuses it with the right code.

| Test case | Request | Expected |
|---|---|---|
| TC-13 | \`GET /api/gov/images/IMG-1001\` with no \`Authorization\` header, then with \`Bearer not-a-real-token\` | 401 both times |
| TC-14 | Ben (\`citizen-ben\`) reads \`IMG-1001\`, which is Anna's | 403 |
| TC-15 | Anna uploads a photo, then tries \`PATCH /api/gov/images/<id>/status\` with \`{ status: 'validated' }\` herself | 403 |
| TC-16 | Anna reads \`IMG-1001\`, and also looks at the response of her own upload | \`citizenId\` is \`*******2345\` and the full number \`85041212345\` appears nowhere in the body |

For the privacy check, look at the **raw text** of the response as well as the parsed field: a leak could hide in
any field, not just \`citizenId\`.

\`\`\`js
const response = await request.get('/api/gov/images/IMG-1001', { headers: ANNA });
const text = await response.text();
expect(text).not.toContain('85041212345');
\`\`\`

## Your task
Complete the four tests. They must pass on the correct API and catch every broken build.`,
      hints: [
        'For TC-13 simply leave out `headers` for the first call; for the second, send `{ Authorization: \'Bearer not-a-real-token\' }`.',
        'For TC-15 first upload with ANNA and read the id from `(await upload.json()).id`, then PATCH `/api/gov/images/${id}/status` with the ANNA headers (Python: an f-string).',
        'Python: `response.text()` gives the raw body; use `assert "85041212345" not in response.text()`.',
      ],
      variants: ['gov-auth-bug', 'gov-owner-bug', 'gov-role-bug', 'gov-mask-bug'],
      starter: {
        javascript: `${ACCESS_JS_HEAD}
test('TC-13 requests without a valid token get 401', async ({ request }) => {
  const noToken = await request.get('/api/gov/images/IMG-1001');
  // TODO: expect 401, then repeat with an invalid token
});

test('TC-14 a citizen cannot read another citizen\\'s image', async ({ request }) => {
  // TODO: Ben reads IMG-1001 (Anna's)
});

test('TC-15 a citizen cannot change the status of an image', async ({ request }) => {
  // TODO: Anna uploads PHOTO, then tries to set its status to 'validated'
});

test('TC-16 the national ID is masked in every response', async ({ request }) => {
  // TODO: check Anna's upload response and GET IMG-1001
});
`,
        python: `${ACCESS_PY_HEAD}

def test_tc13_requests_without_a_valid_token_get_401(api_request_context: APIRequestContext):
    no_token = api_request_context.get("/api/gov/images/IMG-1001")
    # TODO: assert 401, then repeat with an invalid token


def test_tc14_a_citizen_cannot_read_another_citizens_image(api_request_context: APIRequestContext):
    # TODO: Ben reads IMG-1001 (Anna's)
    pass


def test_tc15_a_citizen_cannot_change_the_status_of_an_image(api_request_context: APIRequestContext):
    # TODO: Anna uploads PHOTO, then tries to set its status to "validated"
    pass


def test_tc16_the_national_id_is_masked_in_every_response(api_request_context: APIRequestContext):
    # TODO: check Anna's upload response and GET IMG-1001
    pass
`,
      },
      solution: {
        javascript: `${ACCESS_JS_HEAD}
test('TC-13 requests without a valid token get 401', async ({ request }) => {
  const noToken = await request.get('/api/gov/images/IMG-1001');
  expect(noToken.status()).toBe(401);
  const badToken = await request.get('/api/gov/images/IMG-1001', { headers: { Authorization: 'Bearer not-a-real-token' } });
  expect(badToken.status()).toBe(401);
});

test('TC-14 a citizen cannot read another citizen\\'s image', async ({ request }) => {
  const response = await request.get('/api/gov/images/IMG-1001', { headers: BEN });
  expect(response.status()).toBe(403);
});

test('TC-15 a citizen cannot change the status of an image', async ({ request }) => {
  const upload = await request.post('/api/gov/images', { headers: ANNA, data: PHOTO });
  expect(upload.status()).toBe(201);
  const { id } = await upload.json();
  const response = await request.patch(\`/api/gov/images/\${id}/status\`, { headers: ANNA, data: { status: 'validated' } });
  expect(response.status()).toBe(403);
});

test('TC-16 the national ID is masked in every response', async ({ request }) => {
  const upload = await request.post('/api/gov/images', { headers: ANNA, data: PHOTO });
  expect(upload.status()).toBe(201);
  expect(await upload.text()).not.toContain('85041212345');
  expect((await upload.json()).citizenId).toBe('*******2345');

  const response = await request.get('/api/gov/images/IMG-1001', { headers: ANNA });
  expect(response.status()).toBe(200);
  expect(await response.text()).not.toContain('85041212345');
  expect((await response.json()).citizenId).toBe('*******2345');
});
`,
        python: `${ACCESS_PY_HEAD}

def test_tc13_requests_without_a_valid_token_get_401(api_request_context: APIRequestContext):
    no_token = api_request_context.get("/api/gov/images/IMG-1001")
    assert no_token.status == 401
    bad_token = api_request_context.get("/api/gov/images/IMG-1001", headers={"Authorization": "Bearer not-a-real-token"})
    assert bad_token.status == 401


def test_tc14_a_citizen_cannot_read_another_citizens_image(api_request_context: APIRequestContext):
    response = api_request_context.get("/api/gov/images/IMG-1001", headers=BEN)
    assert response.status == 403


def test_tc15_a_citizen_cannot_change_the_status_of_an_image(api_request_context: APIRequestContext):
    upload = api_request_context.post("/api/gov/images", headers=ANNA, data=PHOTO)
    assert upload.status == 201
    image_id = upload.json()["id"]
    response = api_request_context.patch(f"/api/gov/images/{image_id}/status", headers=ANNA, data={"status": "validated"})
    assert response.status == 403


def test_tc16_the_national_id_is_masked_in_every_response(api_request_context: APIRequestContext):
    upload = api_request_context.post("/api/gov/images", headers=ANNA, data=PHOTO)
    assert upload.status == 201
    assert "85041212345" not in upload.text()
    assert upload.json()["citizenId"] == "*******2345"

    response = api_request_context.get("/api/gov/images/IMG-1001", headers=ANNA)
    assert response.status == 200
    assert "85041212345" not in response.text()
    assert response.json()["citizenId"] == "*******2345"
`,
      },
      artifact: {
        results: [
          { id: 'TC-13', status: 'pass' }, { id: 'TC-14', status: 'pass' }, { id: 'TC-15', status: 'pass' }, { id: 'TC-16', status: 'pass' },
        ],
      },
    }),

    api({
      id: 'workflow-api-tests', title: 'API Tests: Status Workflow and Audit Trail', difficulty: 'hard',
      blurb: 'Drive an image through its lifecycle and check every step is audited.',
      instructions: `# API Tests: Status Workflow and Audit Trail

Workflow tests chain several requests: create something, move it through its states, and check the result of
each step. Each test creates its **own** image, so tests never depend on each other or on leftovers from an
earlier run. That is what makes them reliable.

Two helpers are already written for you:

| Helper | What it does |
|---|---|
| \`uploadPhoto(request)\` (Python \`upload_photo(api)\`) | Anna uploads a valid photo, returns the new id |
| \`setStatus(request, id, data)\` (Python \`set_status(api, image_id, data)\`) | Officer Olga sends \`PATCH /api/gov/images/<id>/status\` with \`data\`, returns the response |

| Test case | Steps | Expected |
|---|---|---|
| TC-08 | upload, validated, approved | 200 each time, and the returned \`status\` follows along |
| TC-09 | upload, approved straight away | 409; a following \`GET\` as officer still shows \`received\` |
| TC-10 | upload, rejected without reason; then rejected with \`reason: 'Glasses reflect the light'\` | 400, then 200 and the reason is stored |
| TC-11 | upload, validated, approved, then \`GET /api/gov/images/<id>/audit\` as officer | The \`status-change\` entries go to \`validated\` and \`approved\`, each with actor \`OFF-7\` |

An audit response looks like \`{ imageId: 'IMG-2042', entries: [ { action: 'upload', ... }, { action: 'status-change', actor: 'OFF-7', to: 'validated', ... } ] }\`.
Filter the entries: \`entries.filter((e) => e.action === 'status-change')\` (Python: \`[e for e in entries if e["action"] == "status-change"]\`).

## Your task
Complete the four tests. They must pass on the correct API and catch every broken build.`,
      hints: [
        'TC-09: after the 409, read the image with `request.get(`/api/gov/images/${id}`, { headers: OLGA })` and check its status is still received.',
        'TC-10: `setStatus(request, id, { status: \'rejected\' })` must give 400; then send `{ status: \'rejected\', reason: \'Glasses reflect the light\' }` and check `(await response.json()).reason`.',
        'TC-11: map the filtered entries to their `to` field and compare with `[\'validated\', \'approved\']` using `toEqual`; also check every actor is OFF-7.',
      ],
      variants: ['gov-transition-bug', 'gov-reason-bug', 'gov-audit-bug'],
      tsEdits: FLOW_TS_EDITS,
      starter: {
        javascript: `${FLOW_JS_HEAD}
test('TC-08 received, validated, approved is allowed', async ({ request }) => {
  const id = await uploadPhoto(request);
  const validated = await setStatus(request, id, { status: 'validated' });
  // TODO: expect 200 and status 'validated', then approve and check again
});

test('TC-09 an image cannot skip validation', async ({ request }) => {
  // TODO: upload, try to approve straight away, expect 409 and an unchanged status
});

test('TC-10 rejecting needs a reason', async ({ request }) => {
  // TODO: reject without a reason (400), then with a reason (200, reason stored)
});

test('TC-11 every status change is in the audit trail', async ({ request }) => {
  // TODO: upload, validate, approve, then read the audit trail as Olga
});
`,
        python: `${FLOW_PY_HEAD}

def test_tc08_received_validated_approved_is_allowed(api_request_context: APIRequestContext):
    image_id = upload_photo(api_request_context)
    validated = set_status(api_request_context, image_id, {"status": "validated"})
    # TODO: assert 200 and status "validated", then approve and check again


def test_tc09_an_image_cannot_skip_validation(api_request_context: APIRequestContext):
    # TODO: upload, try to approve straight away, assert 409 and an unchanged status
    pass


def test_tc10_rejecting_needs_a_reason(api_request_context: APIRequestContext):
    # TODO: reject without a reason (400), then with a reason (200, reason stored)
    pass


def test_tc11_every_status_change_is_in_the_audit_trail(api_request_context: APIRequestContext):
    # TODO: upload, validate, approve, then read the audit trail as Olga
    pass
`,
      },
      solution: {
        javascript: `${FLOW_JS_HEAD}
test('TC-08 received, validated, approved is allowed', async ({ request }) => {
  const id = await uploadPhoto(request);
  const validated = await setStatus(request, id, { status: 'validated' });
  expect(validated.status()).toBe(200);
  expect((await validated.json()).status).toBe('validated');
  const approved = await setStatus(request, id, { status: 'approved' });
  expect(approved.status()).toBe(200);
  expect((await approved.json()).status).toBe('approved');
});

test('TC-09 an image cannot skip validation', async ({ request }) => {
  const id = await uploadPhoto(request);
  const response = await setStatus(request, id, { status: 'approved' });
  expect(response.status()).toBe(409);
  const image = await request.get(\`/api/gov/images/\${id}\`, { headers: OLGA });
  expect((await image.json()).status).toBe('received');
});

test('TC-10 rejecting needs a reason', async ({ request }) => {
  const id = await uploadPhoto(request);
  const noReason = await setStatus(request, id, { status: 'rejected' });
  expect(noReason.status()).toBe(400);
  const withReason = await setStatus(request, id, { status: 'rejected', reason: 'Glasses reflect the light' });
  expect(withReason.status()).toBe(200);
  const image = await withReason.json();
  expect(image.status).toBe('rejected');
  expect(image.reason).toBe('Glasses reflect the light');
});

test('TC-11 every status change is in the audit trail', async ({ request }) => {
  const id = await uploadPhoto(request);
  expect((await setStatus(request, id, { status: 'validated' })).status()).toBe(200);
  expect((await setStatus(request, id, { status: 'approved' })).status()).toBe(200);
  const audit = await request.get(\`/api/gov/images/\${id}/audit\`, { headers: OLGA });
  expect(audit.status()).toBe(200);
  const { entries } = await audit.json();
  const changes = entries.filter((e) => e.action === 'status-change');
  expect(changes.map((e) => e.to)).toEqual(['validated', 'approved']);
  for (const change of changes) {
    expect(change.actor).toBe('OFF-7');
  }
});
`,
        python: `${FLOW_PY_HEAD}

def test_tc08_received_validated_approved_is_allowed(api_request_context: APIRequestContext):
    image_id = upload_photo(api_request_context)
    validated = set_status(api_request_context, image_id, {"status": "validated"})
    assert validated.status == 200
    assert validated.json()["status"] == "validated"
    approved = set_status(api_request_context, image_id, {"status": "approved"})
    assert approved.status == 200
    assert approved.json()["status"] == "approved"


def test_tc09_an_image_cannot_skip_validation(api_request_context: APIRequestContext):
    image_id = upload_photo(api_request_context)
    response = set_status(api_request_context, image_id, {"status": "approved"})
    assert response.status == 409
    image = api_request_context.get(f"/api/gov/images/{image_id}", headers=OLGA)
    assert image.json()["status"] == "received"


def test_tc10_rejecting_needs_a_reason(api_request_context: APIRequestContext):
    image_id = upload_photo(api_request_context)
    no_reason = set_status(api_request_context, image_id, {"status": "rejected"})
    assert no_reason.status == 400
    with_reason = set_status(api_request_context, image_id, {"status": "rejected", "reason": "Glasses reflect the light"})
    assert with_reason.status == 200
    image = with_reason.json()
    assert image["status"] == "rejected"
    assert image["reason"] == "Glasses reflect the light"


def test_tc11_every_status_change_is_in_the_audit_trail(api_request_context: APIRequestContext):
    image_id = upload_photo(api_request_context)
    assert set_status(api_request_context, image_id, {"status": "validated"}).status == 200
    assert set_status(api_request_context, image_id, {"status": "approved"}).status == 200
    audit = api_request_context.get(f"/api/gov/images/{image_id}/audit", headers=OLGA)
    assert audit.status == 200
    changes = [e for e in audit.json()["entries"] if e["action"] == "status-change"]
    assert [e["to"] for e in changes] == ["validated", "approved"]
    for change in changes:
        assert change["actor"] == "OFF-7"
`,
      },
      artifact: {
        results: [
          { id: 'TC-08', status: 'pass' }, { id: 'TC-09', status: 'pass' }, { id: 'TC-10', status: 'pass' }, { id: 'TC-11', status: 'pass' },
        ],
      },
    }),

    {
      id: 'image-data-audit', title: 'SQL: Audit the Pilot Image Data', kind: 'sql', stage: 'execute', concept: 'execute', difficulty: 'medium',
      blurb: 'Find approved images that break the upload rules and images of unknown citizens.',
      instructions: `# SQL: Audit the Pilot Image Data

The API tests prove that **today's** build enforces the rules. But the October pilot ran on an older build where
officers checked the rules by hand. Whatever slipped through is still in the database, and approved images go
straight to the card printer. A **data audit** checks the stored data against the same rules.

Each check is a simple query. To report all problems in one result, glue the queries together with
**UNION ALL**: every part must return the same number of columns.

\`\`\`sql
SELECT id AS image_id, 'too large' AS problem FROM images WHERE status = 'approved' AND size_bytes > 2097152
UNION ALL
SELECT id, 'bad format' FROM images WHERE ...
\`\`\`

A **LEFT JOIN** keeps every image even when no citizen matches; the citizen's columns are then \`NULL\`.
That is how you find **orphans**:

\`\`\`sql
SELECT i.id FROM images i LEFT JOIN citizens c ON c.id = i.citizen_id WHERE c.id IS NULL;
\`\`\`

| Problem label | Rule |
|---|---|
| \`too large\` | status \`approved\` and \`size_bytes\` above 2097152 (any document type) |
| \`bad format\` | status \`approved\` and \`format\` not \`jpeg\` or \`png\` |
| \`bad dimensions\` | status \`approved\`, \`doc_type\` is \`id-photo\` or \`passport-photo\`, and width or height outside 600 to 1200 |
| \`unknown citizen\` | any status, \`citizen_id\` not found in \`citizens\` |

Careful with the edges: an image of exactly 2097152 bytes, or exactly 600 px, is fine. Scans have no pixel rule.

## Your task
Return two columns, **image_id** and **problem** (using exactly the labels above), one row per broken rule.
Order does not matter.

${DATA_SQL}`,
      hints: [
        'Write and run each of the four checks on its own first, then join them with UNION ALL.',
        'For dimensions: `doc_type IN (\'id-photo\', \'passport-photo\') AND (width NOT BETWEEN 600 AND 1200 OR height NOT BETWEEN 600 AND 1200)`. BETWEEN includes both ends.',
        'The orphan check uses `LEFT JOIN citizens c ON c.id = i.citizen_id WHERE c.id IS NULL` and has no status filter.',
      ],
      seedSql,
      starter: { sql: `-- One row per broken rule: image_id, problem.
SELECT id AS image_id, 'too large' AS problem
FROM images
WHERE status = 'approved' AND size_bytes > 2097152
-- TODO: UNION ALL the checks for 'bad format', 'bad dimensions' and 'unknown citizen'
;
` },
      solution: `SELECT id AS image_id, 'too large' AS problem
FROM images
WHERE status = 'approved' AND size_bytes > 2097152
UNION ALL
SELECT id, 'bad format'
FROM images
WHERE status = 'approved' AND format NOT IN ('jpeg', 'png')
UNION ALL
SELECT id, 'bad dimensions'
FROM images
WHERE status = 'approved'
  AND doc_type IN ('id-photo', 'passport-photo')
  AND (width NOT BETWEEN 600 AND 1200 OR height NOT BETWEEN 600 AND 1200)
UNION ALL
SELECT i.id, 'unknown citizen'
FROM images i
LEFT JOIN citizens c ON c.id = i.citizen_id
WHERE c.id IS NULL
ORDER BY image_id, problem;`,
      artifact: {
        results: [
          { id: 'TC-06', status: 'fail', bug: 'BUG-1' },
          { id: 'TC-07', status: 'fail', bug: 'BUG-2' },
        ],
        bugs: [
          {
            id: 'BUG-1', title: 'Approved pilot images break the 2 MB, format and photo dimension rules', severity: 'Major', priority: 'High',
            steps: '1. Connect to the pilot database.\n2. Run the data audit query on the images table for status approved.',
            expected: 'No approved image is larger than 2097152 bytes, uses a format other than JPEG or PNG, or is a photo outside 600 to 1200 px.',
            actual: 'IMG-1003 (3145728 bytes) and IMG-1006 (5242880 bytes) are too large, IMG-1009 is a GIF, IMG-1007 is 1300 x 1300 px. All four are approved and queued for printing.',
          },
          {
            id: 'BUG-2', title: 'Images stored for citizens who are not in the population register', severity: 'Major', priority: 'High',
            steps: '1. Connect to the pilot database.\n2. LEFT JOIN images to citizens on citizen_id and keep rows without a citizen.',
            expected: 'Every image belongs to a registered citizen.',
            actual: 'IMG-1012 (CIT-9) and IMG-1013 (CIT-12, approved) reference citizens that do not exist. Personal data without an owner cannot be corrected or deleted on request.',
          },
        ],
      },
    },

    {
      id: 'audit-log-check', title: 'MongoDB: Gaps in the Audit Trail', kind: 'mongo', stage: 'execute', concept: 'execute', difficulty: 'hard',
      blurb: 'Find approvals with no audit entry and agency reads without a purpose or outside office hours.',
      instructions: `# MongoDB: Gaps in the Audit Trail

The pilot wrote two kinds of documents to MongoDB:
- \`processing_events\`: what happened to an image (\`uploaded\`, \`validated\`, \`approved\`, \`rejected\`)
- \`audit_logs\`: the legal record of who did what (\`status-change\`, \`read\`)

They are written by different parts of the system, so they can disagree. Comparing them is a classic
**reconciliation** check: every approval event must have a matching audit entry, otherwise nobody can prove who
approved the photo.

Agencies have extra rules: every read needs a **purpose** (missing, null or empty means no purpose), and reads are
only allowed in **office hours, from 08:00 up to but not including 18:00 UTC**. 08:00 and 17:59 are fine; 18:00 and
07:59 are not. Officers are not bound by office hours.

Your code is JavaScript, so you can load documents and check them in plain code:

\`\`\`js
const reads = await db.collection('audit_logs').find({ role: 'agency', action: 'read' }).toArray();
const hour = new Date('2026-10-14T22:40:00Z').getUTCHours(); // 22
\`\`\`

\`distinct\` returns a list of the different values of a field, handy for "is there an entry for this image?":
\`await db.collection('audit_logs').distinct('imageId', { action: 'status-change', to: 'approved' })\`.

| Problem label | Rule | id to report |
|---|---|---|
| \`approval without audit entry\` | a \`processing_events\` document with \`type: 'approved'\` whose image has no audit entry with \`action: 'status-change'\` and \`to: 'approved'\` | the event's \`_id\` |
| \`read without purpose\` | an agency \`read\` whose \`purpose\` is missing, null or empty | the log's \`_id\` |
| \`read outside office hours\` | an agency \`read\` before 08:00 or from 18:00 UTC | the log's \`_id\` |

## Your task
Return an array of \`{ id, problem }\` objects, one per broken rule, using exactly the labels above.
Order does not matter.

${DATA_MONGO}`,
      hints: [
        'An audit entry `to: \'validated\'` does not count as an approval entry: filter on both `action` and `to`.',
        '`!log.purpose` is true for a missing field, null and the empty string.',
        'Office hours: `const hour = new Date(log.at).getUTCHours(); if (hour < 8 || hour >= 18) ...`',
      ],
      seedMongo,
      ordered: false,
      starter: { mongodb: `// Return [{ id, problem }, ...], one object per broken rule.
const approvals = await db.collection('processing_events').find({ type: 'approved' }).toArray();
const logs = await db.collection('audit_logs').find({}).toArray();
const problems = [];

// TODO 1: approvals without a matching audit entry -> 'approval without audit entry'
// TODO 2: agency reads without a purpose           -> 'read without purpose'
// TODO 3: agency reads outside 08:00 to 18:00 UTC  -> 'read outside office hours'

return problems;
` },
      solution: `const approvals = await db.collection('processing_events').find({ type: 'approved' }).toArray();
const audited = await db.collection('audit_logs').distinct('imageId', { action: 'status-change', to: 'approved' });
const reads = await db.collection('audit_logs').find({ role: 'agency', action: 'read' }).toArray();
const problems = [];
for (const event of approvals) {
  if (!audited.includes(event.imageId)) problems.push({ id: event._id, problem: 'approval without audit entry' });
}
for (const log of reads) {
  if (!log.purpose) problems.push({ id: log._id, problem: 'read without purpose' });
  const hour = new Date(log.at).getUTCHours();
  if (hour < 8 || hour >= 18) problems.push({ id: log._id, problem: 'read outside office hours' });
}
return problems;`,
      artifact: {
        results: [
          { id: 'TC-12', status: 'fail', bug: 'BUG-3' },
          { id: 'TC-17', status: 'fail', bug: 'BUG-4' },
        ],
        bugs: [
          {
            id: 'BUG-3', title: 'Approvals without an audit entry (EV-06, EV-08)', severity: 'Critical', priority: 'High',
            steps: '1. List processing_events with type approved.\n2. For each image, look for an audit_logs entry with action status-change and to approved.',
            expected: 'Every approval has a matching audit entry naming the officer.',
            actual: 'IMG-1005 (EV-06) has no audit entry at all; IMG-1007 (EV-08) only has the entry for validated. Nobody can prove who approved these two photos.',
          },
          {
            id: 'BUG-4', title: 'Agency reads without a purpose or outside office hours', severity: 'Critical', priority: 'High',
            steps: '1. List audit_logs with role agency and action read.\n2. Check purpose is present and the UTC hour is from 08 to 17.',
            expected: 'Every agency read states a purpose and happens between 08:00 and 18:00 UTC.',
            actual: 'LOG-09 (empty purpose) and LOG-10 (no purpose) by AGY-5; LOG-11 at 22:40, LOG-12 at 18:00 and LOG-14 at 07:59 by AGY-3. The API did not enforce either rule during the pilot.',
          },
        ],
      },
    },

    // ================================================================== REPORT
    step('report', {
      id: 'security-bug-reports', title: 'Security and Privacy Bug Reports', difficulty: 'medium',
      blurb: 'Write bug reports that get security issues fixed without leaking more data.',
      instructions: `# Security and Privacy Bug Reports

A bug report is only as useful as the action it triggers. For security and privacy bugs, two extra things matter:
the **severity** must reflect the harm to citizens, and the report itself must **not leak** personal data.

| Part | Good | Weak |
|---|---|---|
| Title | "Agency reads without a purpose or outside office hours" | "Logs are wrong" |
| Steps | The exact request or query, the token role used | "Check the logs" |
| Expected vs actual | Quotes the rule, lists the affected ids | "It should work" |
| Evidence | Ids like LOG-09, masked national IDs (\`*******2345\`) | Screenshots full of real national IDs |
| Severity | Impact on citizens and the law | How annoying it is for the team |
| Visibility | Restricted to the security team until fixed | Posted in a public channel |

**Severity** describes impact, **priority** describes urgency of the fix. They usually move together for security
bugs, but not always: a cosmetic typo on the launch page can be low severity and high priority.

A concrete example: "A citizen can read another citizen's passport photo by changing the id in the URL" is
**Critical**: it exposes personal data of every citizen and is trivial to exploit.

## Your task
Answer the questions about the bugs found in this project.`,
      hints: [
        'A good title says what is wrong and where, in one line.',
        'Severity: who is harmed and how badly, if this reaches production?',
        'Evidence should prove the bug without copying more personal data than needed.',
      ],
      questions: [
        {
          q: 'Which is the best title for BUG-3?',
          options: ['Audit broken', 'Approvals without an audit entry (EV-06, EV-08)', 'Olga forgot to log', 'URGENT!!! database problem'],
          answer: 1,
          why: 'It says what is wrong, where, and which records prove it. It blames nobody and stays factual.',
          hint: 'Look for the title that is specific, factual and neutral.',
        },
        {
          q: 'What severity fits "A citizen can read another citizen\'s passport photo through the API"?',
          options: ['Minor', 'Major', 'Critical', 'Trivial'],
          answer: 2,
          why: 'It exposes personal data of every citizen, breaks data protection law and is easy to exploit: Critical.',
          hint: 'Think about how many people are affected and whether it breaks the law.',
        },
        {
          q: 'Which evidence belongs in the report for BUG-4?',
          options: ['A full export of the affected citizens with names and national IDs', 'The log ids (LOG-09, LOG-10, LOG-11, LOG-12, LOG-14), the agency actor ids and the query used', 'A photo of the affected passports', 'Nothing, security bugs need no evidence'],
          answer: 1,
          why: 'Ids and the query let developers reproduce the bug without spreading personal data further.',
          hint: 'Prove the bug, but copy as little personal data as possible.',
        },
        {
          q: 'Which practices are right for security and privacy bug reports? (select all that apply)',
          options: ['Restrict the report\'s visibility until the bug is fixed', 'Include the exact request and the role of the token used', 'Mask national IDs in the evidence', 'Post the steps in the public issue tracker so citizens are warned'],
          answer: [0, 1, 2],
          why: 'Public steps would teach attackers how to exploit the bug before it is fixed. Restricted, precise and masked is the standard.',
          hint: 'Who could read a public tracker?',
        },
      ],
    }, {
      section: 'Defects',
      md: `| Bug | Title | Severity | Priority |
|---|---|---|---|
| BUG-3 | Approvals without an audit entry (EV-06, EV-08) | Critical | High |
| BUG-4 | Agency reads without a purpose or outside office hours | Critical | High |
| BUG-1 | Approved pilot images break the 2 MB, format and photo dimension rules | Major | High |
| BUG-2 | Images stored for citizens who are not in the population register | Major | High |

All four reports are restricted to the project and security team. Evidence uses record ids and masked national IDs only.`,
    }),

    step('report', {
      id: 'go-no-go', title: 'Test Summary and Go or No-Go', difficulty: 'medium',
      blurb: 'Sum up the results and recommend whether GovImage can launch for the public.',
      instructions: `# Test Summary and Go or No-Go

The **test summary report** answers one question for decision makers: *is it safe to launch?* It is short and
built on facts: what was tested, what was found, what is still open, and a clear recommendation.

Your results:

| Area | Test cases | Passed | Failed |
|---|---|---|---|
| Upload validation (API) | 5 | 5 | 0 |
| Status workflow and audit (API) | 4 | 4 | 0 |
| Access control and privacy (API) | 4 | 4 | 0 |
| Data audit (SQL and MongoDB) | 4 | 0 | 4 |
| **Total** | **17** | **13** | **4** |

Open bugs: 2 Critical (BUG-3 audit gaps, BUG-4 agency reads), 2 Major (BUG-1 invalid approved images, BUG-2 orphan images).

The recommendation is not just "go" or "no-go": a good one names the **conditions**. For example: "No-go until
BUG-3 and BUG-4 are fixed and retested; launch is possible once the pilot data is cleaned up under an agreed plan."

Remember the exit criteria from the plan: no open Critical bug, privacy and audit checks passed.

## Your task
Answer the questions and complete the report.`,
      hints: [
        'Pass rate = passed / executed. 13 / 17 is a bit more than three quarters.',
        'Compare the open bugs with the exit criteria you agreed during planning.',
        'A test summary is for decision makers: facts and a recommendation, not opinions about people.',
      ],
      questions: [
        {
          q: 'What is the pass rate of the executed test cases?',
          options: ['59%', '76%', '82%', '100%'],
          answer: 1,
          why: '13 passed out of 17 executed: 13 / 17 is about 76%.',
          hint: 'Divide passed by executed.',
        },
        {
          q: 'All automated API tests pass. Why is the recommendation still not an unconditional "go"?',
          options: ['Because 76% is below 80%', 'Because two Critical bugs are open: the audit trail and agency access rules failed on real pilot data, which breaks the agreed exit criteria', 'Because the tests were written in JavaScript', 'Because the API is too fast'],
          answer: 1,
          why: 'The exit criteria say no open Critical bug and passed audit and privacy checks. A pass rate alone never decides a launch.',
          hint: 'Go back to the exit criteria from the planning stage.',
        },
        {
          q: 'Which recommendation is best?',
          options: ['Go: the API tests are green', 'No-go, forever: the service is not secure', 'No-go until BUG-3 and BUG-4 are fixed and retested; go after that, with a data clean-up plan for BUG-1 and BUG-2 before the pilot images are printed', 'Ask the developers what they think'],
          answer: 2,
          why: 'It is clear, tied to the open risks, and says exactly what must happen for a "go".',
          hint: 'Pick the answer that names conditions for launching.',
        },
        {
          q: 'What belongs in the test summary report? (select all that apply)',
          options: ['Scope covered and not covered', 'Results by area and test case', 'Open bugs by severity', 'The recommendation and its conditions', 'Which developer caused the most bugs'],
          answer: [0, 1, 2, 3],
          why: 'The report is about the product\'s quality and the launch risk, not about blaming people.',
          hint: 'Which option is about people rather than the product?',
        },
      ],
    }, {
      section: 'Summary',
      md: `**Scope:** GovImage API (upload validation, status workflow, access control, privacy, audit) and the October pilot data. The citizen portal and card printing were out of scope.

| Area | Executed | Passed | Failed |
|---|---|---|---|
| Upload validation (API) | 5 | 5 | 0 |
| Status workflow and audit (API) | 4 | 4 | 0 |
| Access control and privacy (API) | 4 | 4 | 0 |
| Data audit (SQL and MongoDB) | 4 | 0 | 4 |
| Total | 17 | 13 | 4 |

Pass rate 76%. Open bugs: 2 Critical (BUG-3, BUG-4), 2 Major (BUG-1, BUG-2).

**Recommendation: no-go** for the public launch until BUG-3 (approvals without audit entry) and BUG-4 (agency reads without purpose or outside office hours) are fixed and retested. Then **go**, provided the pilot data is cleaned up (BUG-1, BUG-2) before any pilot image is printed. The automated API suite runs on every build as a regression safety net.`,
    }),
  ],
};
