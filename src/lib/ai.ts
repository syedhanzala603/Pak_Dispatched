import { GoogleGenAI, Type } from '@google/genai';
import type { DisruptionProofPhoto, VerificationDocument } from '../db/schema.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_INLINE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

function resolveGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.PAK_GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GEMINI_API_KEY?.trim() ||
    ''
  );
}

export class AiConfigError extends Error {
  statusCode = 503;

  constructor(
    message = 'AI key is not configured. Add PAK_GEMINI_API_KEY in Settings > Secrets.'
  ) {
    super(message);
    this.name = 'AiConfigError';
  }
}

export class AiUpstreamError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'AiUpstreamError';
    this.statusCode = statusCode;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new AiConfigError(
      'AI features require PAK_GEMINI_API_KEY in Settings > Secrets. Add your key and retry.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function docToInlinePart(doc: VerificationDocument | null | undefined) {
  if (!doc || typeof doc.dataUrl !== 'string') return null;
  const match = doc.dataUrl.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  let mimeType = match[1].toLowerCase().trim();
  if (mimeType === 'image/jpg') {
    mimeType = 'image/jpeg';
  }
  if (!ALLOWED_INLINE_MIME_TYPES.has(mimeType)) {
    return null;
  }

  const base64Data = match[2];
  if (!base64Data) return null;

  return {
    inlineData: {
      mimeType,
      data: base64Data,
    },
  };
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackError: string): T {
  const clean = (rawText || '').trim();
  if (!clean) {
    throw new AiUpstreamError(fallbackError);
  }
  try {
    return JSON.parse(clean) as T;
  } catch (error) {
    throw new AiUpstreamError(
      `${fallbackError}: malformed JSON returned from AI model.`,
      502
    );
  }
}

export interface FreightRateEstimateInput {
  pickupCity: string;
  deliveryCity: string;
  cargoCategory: string;
  cargoWeight: number;
  truckType: string;
}

export interface FreightRateEstimateResult {
  recommendedMinPkr: number;
  recommendedMaxPkr: number;
  suggestedTargetPkr: number;
  estimatedDistanceKm: number;
  estimatedTransitTime: string;
  fuelAndTollNotes: string;
  pricingRationale: string;
}

export async function estimatePakistanFreightRate(
  input: FreightRateEstimateInput
): Promise<FreightRateEstimateResult> {
  const ai = getAiClient();

  const prompt = [
    'You are a senior Pakistani commercial road freight pricing analyst for Pak Dispatched.',
    'Estimate a realistic B2B truckload market freight quote in Pakistani Rupees (PKR) for the specified domestic Pakistan route.',
    'Factor in realistic Pakistan highway distances (M-1, M-2, M-3, M-4, M-5, N-5, N-55), high-speed diesel fuel cost, motorway/NHA toll plazas, driver allowance, cargo weight, and truck type.',
    'Return integer PKR amounts rounded to the nearest 1,000 PKR.',
    '',
    `Origin City: ${input.pickupCity}`,
    `Destination City: ${input.deliveryCity}`,
    `Cargo Category: ${input.cargoCategory}`,
    `Cargo Weight: ${input.cargoWeight} Metric Tons`,
    `Required Truck Type: ${input.truckType}`,
  ].join('\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedMinPkr: {
              type: Type.INTEGER,
              description: 'Lower competitive market rate in PKR.',
            },
            recommendedMaxPkr: {
              type: Type.INTEGER,
              description: 'Upper fair market rate in PKR.',
            },
            suggestedTargetPkr: {
              type: Type.INTEGER,
              description: 'Balanced target budget in PKR for fast carrier bids.',
            },
            estimatedDistanceKm: {
              type: Type.INTEGER,
              description: 'Approximate road distance in kilometers between the Pakistani cities.',
            },
            estimatedTransitTime: {
              type: Type.STRING,
              description: 'Realistic highway transit duration, e.g. "28 - 34 hours".',
            },
            fuelAndTollNotes: {
              type: Type.STRING,
              description: 'Short note on highway corridor, fuel, and toll expectations.',
            },
            pricingRationale: {
              type: Type.STRING,
              description: '2-3 sentence explanation of why this PKR range fits this truck & load.',
            },
          },
          required: [
            'recommendedMinPkr',
            'recommendedMaxPkr',
            'suggestedTargetPkr',
            'estimatedDistanceKm',
            'estimatedTransitTime',
            'fuelAndTollNotes',
            'pricingRationale',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<FreightRateEstimateResult>(
      response.text,
      'Gemini did not return a freight rate estimate'
    );

    const minPkr = Math.max(5000, Math.round(Number(parsed.recommendedMinPkr) || 0));
    const maxPkr = Math.max(minPkr, Math.round(Number(parsed.recommendedMaxPkr) || minPkr));
    const targetPkr = Math.min(
      maxPkr,
      Math.max(minPkr, Math.round(Number(parsed.suggestedTargetPkr) || Math.round((minPkr + maxPkr) / 2)))
    );

    return {
      recommendedMinPkr: minPkr,
      recommendedMaxPkr: maxPkr,
      suggestedTargetPkr: targetPkr,
      estimatedDistanceKm: Math.max(10, Math.round(Number(parsed.estimatedDistanceKm) || 100)),
      estimatedTransitTime: String(parsed.estimatedTransitTime || '24 - 36 hours'),
      fuelAndTollNotes: String(parsed.fuelAndTollNotes || ''),
      pricingRationale: String(parsed.pricingRationale || ''),
    };
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiUpstreamError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Gemini rate estimation request failed.';
    throw new AiUpstreamError(message);
  }
}

export interface KycDuplicateFlag {
  field: string;
  matchedValue: string;
  matchedRecordCode: string;
  matchedOwnerLabel: string;
}

export interface CompanyKycAiResult {
  riskLevel: 'Low' | 'Medium' | 'High';
  documentTypeDetected: string;
  extractedCompanyName: string;
  extractedNtnNumber: string;
  extractedRegistrationNumber: string;
  formMatchStatus: 'Matched' | 'Partial Match' | 'Mismatch' | 'No Document';
  redFlags: string[];
  recommendedAdminAction: 'Approve' | 'Manual Check' | 'Reject';
  reasoning: string;
}

export async function inspectCompanyKycWithAi(input: {
  company: {
    code: string;
    accountType: string;
    companyName: string;
    contactPerson: string;
    city: string;
    ntnNumber: string;
    registrationNumber: string;
    verificationDoc: VerificationDocument | null;
  };
  duplicateFlags: KycDuplicateFlag[];
}): Promise<CompanyKycAiResult> {
  const ai = getAiClient();
  const { company, duplicateFlags } = input;
  const docPart = docToInlinePart(company.verificationDoc);
  const todayIso = new Date().toISOString().slice(0, 10);

  const duplicateSummary =
    duplicateFlags.length > 0
      ? duplicateFlags
          .map(
            (d) =>
              `- DUPLICATE ALERT: ${d.field} "${d.matchedValue}" already belongs to ${d.matchedRecordCode} (${d.matchedOwnerLabel})`
          )
          .join('\n')
      : 'None detected in platform database.';

  const promptText = [
    `Today's Date: ${todayIso}`,
    'You are the Senior Fraud & Compliance Officer AI for Pak Dispatched (Pakistan B2B Freight Marketplace).',
    'Inspect the submitted company verification record and any attached image/PDF document (FBR NTN Certificate, SECP Incorporation Certificate, Chamber Certificate, or Fleet Registration).',
    'Carefully check for:',
    '1. Whether the uploaded file is genuinely an official Pakistani business/tax document (vs screenshot, blank page, random photo, blurry/unreadable, or irrelevant file).',
    '2. Whether the Company Name, NTN number, and Registration number visible on the document match the submitted form values.',
    '3. Visual signs of tampering, mismatched fonts, edited text overlays, or suspicious inconsistencies.',
    '4. Any cross-account database duplicates listed below.',
    '5. If no document is attached or the attachment cannot be parsed, set formMatchStatus to "No Document" and riskLevel to "High".',
    '',
    'Submitted Form Values:',
    `- Organization Code: ${company.code}`,
    `- Account Type: ${company.accountType}`,
    `- Company Name: ${company.companyName}`,
    `- Contact Person: ${company.contactPerson}`,
    `- City: ${company.city}`,
    `- Submitted FBR NTN Number: ${company.ntnNumber || 'Not provided'}`,
    `- Submitted SECP / Reg Number: ${company.registrationNumber || 'Not provided'}`,
    `- Attachment Name: ${company.verificationDoc?.name || 'No file attached'} (${company.verificationDoc?.mimeType || 'none'})`,
    '',
    'Cross-Account Duplicate Checks:',
    duplicateSummary,
  ].join('\n');

  const contents = docPart ? [docPart, { text: promptText }] : promptText;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: {
              type: Type.STRING,
              enum: ['Low', 'Medium', 'High'],
            },
            documentTypeDetected: {
              type: Type.STRING,
              description: 'What document type was actually seen (e.g. FBR NTN Certificate, SECP Form II, Unreadable, No Document, Irrelevant Photo).',
            },
            extractedCompanyName: {
              type: Type.STRING,
              description: 'Company/business name extracted from document, or "Not visible".',
            },
            extractedNtnNumber: {
              type: Type.STRING,
              description: 'NTN / Tax ID read from the document, or "Not visible".',
            },
            extractedRegistrationNumber: {
              type: Type.STRING,
              description: 'SECP / Chamber / Reg number read from the document, or "Not visible".',
            },
            formMatchStatus: {
              type: Type.STRING,
              enum: ['Matched', 'Partial Match', 'Mismatch', 'No Document'],
            },
            redFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific compliance, tampering, readability, mismatch, or duplicate red flags.',
            },
            recommendedAdminAction: {
              type: Type.STRING,
              enum: ['Approve', 'Manual Check', 'Reject'],
            },
            reasoning: {
              type: Type.STRING,
              description: 'Concise 2-3 sentence audit summary for the admin reviewer.',
            },
          },
          required: [
            'riskLevel',
            'documentTypeDetected',
            'extractedCompanyName',
            'extractedNtnNumber',
            'extractedRegistrationNumber',
            'formMatchStatus',
            'redFlags',
            'recommendedAdminAction',
            'reasoning',
          ],
        },
      },
    });

    return parseJsonResponse<CompanyKycAiResult>(
      response.text,
      'Gemini did not return a company KYC audit'
    );
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiUpstreamError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Gemini company KYC check failed.';
    throw new AiUpstreamError(message);
  }
}

export interface FleetKycAiResult {
  riskLevel: 'Low' | 'Medium' | 'High';
  documentTypeDetected: string;
  extractedIdentifier: string;
  extractedExpiryDate: string;
  expiryStatus: 'Valid' | 'Expired' | 'Unreadable';
  formMatchStatus: 'Matched' | 'Partial Match' | 'Mismatch' | 'No Document';
  redFlags: string[];
  recommendedAdminAction: 'Approve' | 'Manual Check' | 'Reject';
  reasoning: string;
}

export async function inspectFleetKycWithAi(input: {
  kind: 'driver' | 'vehicle';
  record:
    | {
        kind: 'driver';
        code: string;
        name: string;
        city: string;
        cnicNumber: string;
        licenseNumber: string;
        licenseExpiry: string;
        cnicDoc: VerificationDocument | null;
        licenseDoc: VerificationDocument | null;
      }
    | {
        kind: 'vehicle';
        code: string;
        registration: string;
        truckType: string;
        capacityTons: number;
        homeHub: string;
        routePermitNumber: string;
        fitnessExpiry: string;
        registrationDoc: VerificationDocument | null;
        fitnessDoc: VerificationDocument | null;
      };
  duplicateFlags: KycDuplicateFlag[];
}): Promise<FleetKycAiResult> {
  const ai = getAiClient();
  const todayIso = new Date().toISOString().slice(0, 10);

  const duplicateSummary =
    input.duplicateFlags.length > 0
      ? input.duplicateFlags
          .map(
            (d) =>
              `- DUPLICATE ALERT: ${d.field} "${d.matchedValue}" already belongs to ${d.matchedRecordCode} (${d.matchedOwnerLabel})`
          )
          .join('\n')
      : 'None detected in platform database.';

  const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

  if (input.record.kind === 'driver') {
    const cnicPart = docToInlinePart(input.record.cnicDoc);
    const licensePart = docToInlinePart(input.record.licenseDoc);
    if (cnicPart) parts.push(cnicPart);
    if (licensePart) parts.push(licensePart);

    parts.push({
      text: [
        `Today's Date: ${todayIso}`,
        'You are the Fleet Safety & Fraud Verification AI for Pak Dispatched.',
        'Inspect this Pakistani commercial truck driver KYC submission and attached CNIC / HTV Driving License document(s).',
        'Verify:',
        '1. Whether the uploaded images/PDFs are valid NADRA CNIC and/or Pakistani HTV Driving License documents (not random photos or blank images).',
        '2. Whether the driver name, 13-digit CNIC, and HTV License number match the submitted form values.',
        '3. Whether the license expiry date on the form or printed on the card is valid or EXPIRED relative to Today\'s Date.',
        '4. Whether there are visual tampering signs or duplicate CNIC/License alerts across other accounts.',
        '',
        'Submitted Driver Form Values:',
        `- Driver Code: ${input.record.code}`,
        `- Full Name: ${input.record.name}`,
        `- City: ${input.record.city}`,
        `- Submitted CNIC Number: ${input.record.cnicNumber || 'Not provided'}`,
        `- Submitted HTV License Number: ${input.record.licenseNumber || 'Not provided'}`,
        `- Submitted License Expiry: ${input.record.licenseExpiry || 'Not provided'}`,
        `- CNIC Doc: ${input.record.cnicDoc?.name || 'Missing'}`,
        `- License Doc: ${input.record.licenseDoc?.name || 'Missing'}`,
        '',
        'Cross-Account Duplicate Checks:',
        duplicateSummary,
      ].join('\n'),
    });
  } else {
    const regPart = docToInlinePart(input.record.registrationDoc);
    const fitnessPart = docToInlinePart(input.record.fitnessDoc);
    if (regPart) parts.push(regPart);
    if (fitnessPart) parts.push(fitnessPart);

    parts.push({
      text: [
        `Today's Date: ${todayIso}`,
        'You are the Fleet Safety & Fraud Verification AI for Pak Dispatched.',
        'Inspect this Pakistani commercial truck KYC submission and attached Registration Smart Card / Fitness & Route Permit document(s).',
        'Verify:',
        '1. Whether the uploaded images/PDFs are valid Pakistani Excise & Taxation Registration Book/Smart Card and Fitness/Route Permit certificates.',
        '2. Whether the vehicle registration plate number and route permit number match the submitted form values.',
        '3. Whether the fitness certificate expiry date on the form or document is valid or EXPIRED relative to Today\'s Date.',
        '4. Whether there are visual tampering signs or duplicate registration plate / permit alerts across other carriers.',
        '',
        'Submitted Vehicle Form Values:',
        `- Vehicle Code: ${input.record.code}`,
        `- Registration Plate: ${input.record.registration}`,
        `- Truck Type: ${input.record.truckType} (${input.record.capacityTons} Tons)`,
        `- Home Hub: ${input.record.homeHub}`,
        `- Submitted Route Permit No.: ${input.record.routePermitNumber || 'Not provided'}`,
        `- Submitted Fitness Expiry: ${input.record.fitnessExpiry || 'Not provided'}`,
        `- Registration Doc: ${input.record.registrationDoc?.name || 'Missing'}`,
        `- Fitness Doc: ${input.record.fitnessDoc?.name || 'Missing'}`,
        '',
        'Cross-Account Duplicate Checks:',
        duplicateSummary,
      ].join('\n'),
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: parts,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: {
              type: Type.STRING,
              enum: ['Low', 'Medium', 'High'],
            },
            documentTypeDetected: {
              type: Type.STRING,
              description: 'Document types detected across uploads (e.g. NADRA CNIC & HTV License, Excise Smart Card, Missing/Unreadable).',
            },
            extractedIdentifier: {
              type: Type.STRING,
              description: 'Extracted CNIC / License / Registration plate read from the uploaded files, or "Not visible".',
            },
            extractedExpiryDate: {
              type: Type.STRING,
              description: 'Expiry date read from document (or submitted value if clear), or "Not visible".',
            },
            expiryStatus: {
              type: Type.STRING,
              enum: ['Valid', 'Expired', 'Unreadable'],
            },
            formMatchStatus: {
              type: Type.STRING,
              enum: ['Matched', 'Partial Match', 'Mismatch', 'No Document'],
            },
            redFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific red flags (mismatch, expiry, blurred/irrelevant upload, tampering clues, DB duplicates).',
            },
            recommendedAdminAction: {
              type: Type.STRING,
              enum: ['Approve', 'Manual Check', 'Reject'],
            },
            reasoning: {
              type: Type.STRING,
              description: 'Concise 2-3 sentence compliance explanation for the admin.',
            },
          },
          required: [
            'riskLevel',
            'documentTypeDetected',
            'extractedIdentifier',
            'extractedExpiryDate',
            'expiryStatus',
            'formMatchStatus',
            'redFlags',
            'recommendedAdminAction',
            'reasoning',
          ],
        },
      },
    });

    return parseJsonResponse<FleetKycAiResult>(
      response.text,
      'Gemini did not return a fleet KYC audit'
    );
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiUpstreamError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Gemini fleet KYC check failed.';
    throw new AiUpstreamError(message);
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(resolveGeminiApiKey());
}

export function computeUnverifiedDelayPenaltyPkr(input: {
  farePkr: number;
  delayMinutes: number;
  verificationStatus: string;
}): number {
  if (input.verificationStatus === 'Verified') return 0;
  const delay = Math.max(0, Math.round(input.delayMinutes || 0));
  if (delay <= 120) return 0;
  const fare = Math.max(0, Math.round(input.farePkr || 0));
  if (fare <= 0) return 0;

  const billableHours = Math.ceil((delay - 120) / 60);
  const perHourRate = Math.max(1500, Math.round(fare * 0.005));
  const rawPenalty = billableHours * perHourRate;
  const maxPenalty = Math.round(fare * 0.1);
  const capped = Math.min(rawPenalty, maxPenalty);
  return Math.round(capped / 100) * 100;
}

export interface DisruptionProofAiResult {
  verificationStatus: 'Verified' | 'Suspicious' | 'Mismatch' | 'No Proof';
  riskLevel: 'Low' | 'Medium' | 'High';
  visualEvidenceDetected: string;
  matchesClaim: boolean;
  realisticDelayMinutes: number;
  redFlags: string[];
  recommendedAction: string;
  reasoning: string;
}

export async function inspectDisruptionProofWithAi(input: {
  shipmentCode: string;
  corridor: string;
  category: string;
  severity: string;
  title: string;
  description: string;
  locationLabel: string;
  delayMinutes: number;
  telemetrySpeedKmh: number;
  gpsDistanceDriftKm: number | null;
  captureMode: string;
  duplicatePhotoAlerts: string[];
  proofPhoto: DisruptionProofPhoto | null;
}): Promise<DisruptionProofAiResult> {
  const ai = getAiClient();
  const todayIso = new Date().toISOString().slice(0, 10);

  const imagePart = input.proofPhoto
    ? docToInlinePart({
        name: input.proofPhoto.name,
        sizeKb: input.proofPhoto.sizeKb,
        mimeType: input.proofPhoto.mimeType,
        dataUrl: input.proofPhoto.dataUrl,
      })
    : null;

  const telemetryLines = [
    `- Telemetry Speed at Report Time: ${input.telemetrySpeedKmh} km/h`,
    `- GPS Distance Drift from Last Truck Telemetry: ${
      typeof input.gpsDistanceDriftKm === 'number'
        ? `${input.gpsDistanceDriftKm} km`
        : 'Not measurable'
    }`,
    `- Photo Capture Method: ${input.captureMode || 'None'}`,
    `- Reused / Duplicate Photo Check: ${
      input.duplicatePhotoAlerts.length > 0
        ? input.duplicatePhotoAlerts.join('; ')
        : 'Unique photo (not seen in earlier trips)'
    }`,
  ];

  const promptText = [
    `Today's Date: ${todayIso}`,
    'You are the Freight Anti-Fraud & Breakdown Verification AI for Pak Dispatched (Pakistan Commercial Logistics).',
    'A carrier/driver reported a route breakdown or highway disruption. Inspect the attached live camera photo AND the GPS/speed telemetry below to determine whether this claim is genuine or fake/exaggerated.',
    '',
    'Strict Anti-Fraud Rules:',
    '1. If no photo is attached, verificationStatus MUST be "No Proof" and riskLevel "High".',
    '2. If the photo appears to be a photo of another phone/laptop screen, blurry/dark blank image, indoor room, or completely unrelated to the claimed truck/road issue, mark verificationStatus "Mismatch" or "Suspicious" and riskLevel "High".',
    '3. If duplicate photo alerts exist (same photo hash used on another shipment), mark "Mismatch" and riskLevel "High".',
    '4. If truck speed > 20 km/h while claiming stationary breakdown (engine failure, puncture, accident, weigh station hold), flag speed mismatch as a major red flag ("Suspicious" or "Mismatch").',
    '5. If GPS distance drift between device photo GPS and truck route telemetry exceeds 25 km, flag location spoofing/mismatch.',
    '6. Estimate realisticDelayMinutes for the actual issue shown in the photo (e.g., tyre change 60-90 min, fog hold 120-240 min, major axle/engine fault 360-720 min).',
    '',
    'Disruption Claim Details:',
    `- Shipment: ${input.shipmentCode} (${input.corridor})`,
    `- Category: ${input.category}`,
    `- Severity: ${input.severity}`,
    `- Headline: ${input.title}`,
    `- Checkpoint / Location: ${input.locationLabel}`,
    `- Claimed Delay: ${input.delayMinutes} minutes`,
    `- Description: ${input.description}`,
    '',
    'Telemetry & Forensic Signals:',
    ...telemetryLines,
  ].join('\n');

  const contents = imagePart ? [imagePart, { text: promptText }] : promptText;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verificationStatus: {
              type: Type.STRING,
              enum: ['Verified', 'Suspicious', 'Mismatch', 'No Proof'],
            },
            riskLevel: {
              type: Type.STRING,
              enum: ['Low', 'Medium', 'High'],
            },
            visualEvidenceDetected: {
              type: Type.STRING,
              description: 'What is visibly shown in the attached photo, or "No proof photo attached".',
            },
            matchesClaim: {
              type: Type.BOOLEAN,
              description: 'True only if the photo + GPS/speed signals genuinely match the claimed disruption.',
            },
            realisticDelayMinutes: {
              type: Type.INTEGER,
              description: 'Realistic delay in minutes warranted by the visible evidence.',
            },
            redFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific red flags (screen recapture, speed mismatch, GPS drift, reused photo, vague evidence).',
            },
            recommendedAction: {
              type: Type.STRING,
              description: 'Short dispatch recommendation (e.g. "Accept genuine delay", "Hold balance payout & call driver", "Dispatch replacement truck").',
            },
            reasoning: {
              type: Type.STRING,
              description: 'Concise 2-3 sentence summary explaining the audit verdict for Shipper and Admin.',
            },
          },
          required: [
            'verificationStatus',
            'riskLevel',
            'visualEvidenceDetected',
            'matchesClaim',
            'realisticDelayMinutes',
            'redFlags',
            'recommendedAction',
            'reasoning',
          ],
        },
      },
    });

    return parseJsonResponse<DisruptionProofAiResult>(
      response.text,
      'Gemini did not return a disruption proof audit'
    );
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiUpstreamError) {
      throw error;
    }
    const message =
      error instanceof Error ? error.message : 'Gemini disruption proof inspection failed.';
    throw new AiUpstreamError(message);
  }
}

