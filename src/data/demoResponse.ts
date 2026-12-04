import type { FreightResponse } from '../types/freight';

export const DEMO_FREIGHT_RESPONSE: FreightResponse = {
  ok: true,
  fileName: 'PO-2026-4418-Ningbo-Industrial-Valves.pdf',
  generatedAt: '2026-12-04T09:15:00.000Z',
  po: {
    poNumber: 'PO-MCT-2026-4418',
    supplierName: 'Ningbo Beilun Fluid Systems Co., Ltd.',
    items: [
      {
        line: 1,
        description: 'DN150 Stainless Steel Flanged Gate Valves (ANSI Class 300), crated on ISPM-15 pallets',
        quantity: 24,
        unit: 'pcs',
        totalWeightKg: 1440,
        lengthCm: 120,
        widthCm: 100,
        heightCm: 95,
        dimensionsApplyTo: 'per crate (3 crates)',
        dangerousGoods: false,
      },
      {
        line: 2,
        description: 'Pneumatic Rotary Actuators with Solenoid Control Assemblies',
        quantity: 40,
        unit: 'sets',
        totalWeightKg: 680,
        lengthCm: 120,
        widthCm: 80,
        heightCm: 85,
        dimensionsApplyTo: 'per pallet (2 pallets)',
        dangerousGoods: false,
      },
      {
        line: 3,
        description: 'Industrial Anti-Seize Thread Sealant & Valve Calibration Grease (UN 1993, Class 3)',
        quantity: 6,
        unit: 'drums',
        totalWeightKg: 132,
        lengthCm: 60,
        widthCm: 60,
        heightCm: 72,
        dimensionsApplyTo: 'per palletized drum set (1 pallet)',
        dangerousGoods: true,
      },
      {
        line: 4,
        description: 'PTFE Ring Gasket & Stud Bolt Replacement Kits',
        quantity: 60,
        unit: 'kits',
        totalWeightKg: 218,
        lengthCm: 80,
        widthCm: 60,
        heightCm: 55,
        dimensionsApplyTo: 'total consolidated carton',
        dangerousGoods: false,
      },
    ],
  },
  totals: {
    totalWeightKg: 2470,
    totalCbm: 6.18,
    totalPackages: 7,
    airChargeableKg: 2470,
    expressChargeableKg: 2470,
    seaRevenueTons: 6.18,
    dangerousGoods: true,
    suggestedModes: ['Sea LCL (DG Approved)', 'Sea 20ft FCL', 'Air Freight (Split Non-DG)'],
  },
  origin: 'Ningbo, China',
  incoterm: 'FOB',
  readyDate: '2026-12-14',
  warnings: [
    'Line 3 contains Dangerous Goods (UN 1993, Class 3). Carrier DG approval, valid SDS, and IMDG/IATA Shipper Declaration are mandatory prior to booking.',
    'Confirm FOB Ningbo terminal handling cut-off (typically 4 days prior to vessel ETD for DG cargo at Beilun Terminal).',
  ],
  advisories: [
    'At 6.18 CBM and 2,470 kg, Sea LCL is significantly more economical than Air Freight; however, because Line 3 is Class 3 DG, verify whether a dedicated 20ft FCL avoids LCL DG co-loading surcharges and delays.',
    'For Muscat delivery, ocean containers discharge at Port of Sohar with bonded truck transit (~2.5 hours) to Muscat industrial zones, while air cargo arrives directly at Muscat International Airport (MCT).',
  ],
  laneSummary:
    'The Ningbo (CNNGB) to Muscat / Sohar (OMSOH / MCT) lane has frequent weekly sailings via Jebel Ali or direct Gulf feeder strings with typical port-to-port ocean transit of 18–23 days. Air cargo via Dubai (DXB) or Doha (DOH) hubs delivers to MCT in 4–6 days but carries strict DG acceptance fees and substantially higher freight spend for dense 2.47-ton industrial hardware.',
  recommendation:
    'Request binding quotes from the top 3 forwarders with established Oman customs brokerage (Kuehne+Nagel Oman, DHL Global Forwarding Oman, and Maersk Logistics & Services Oman). Prioritize Sea LCL with DG acceptance or a dedicated 20ft FCL into Port of Sohar plus bonded drayage to Muscat, and only split non-DG actuator spares onto Air Freight if plant maintenance schedules require delivery before late December.',
  options: [
    {
      provider: 'Kuehne+Nagel Oman',
      providerType: 'Global Freight Forwarder',
      website: 'https://home.kuehne-nagel.com',
      omanPresence: 'Muscat office & Sohar customs brokerage',
      mode: 'Sea LCL',
      service: 'KN LCL Direct (Ningbo → Sohar + Muscat delivery)',
      indicativePrice: 128,
      currency: 'USD',
      priceBasis: 'W/M',
      priceType: 'Indicative tariff',
      estimatedTotal: 1490,
      transitDays: 20,
      contactEmail: 'rfq.oman@kuehne-nagel.example',
      sourceUrl: 'https://mykn.kuehne-nagel.com',
      confidence: 'high',
      score: 92,
      notes: 'Strong IMDG Class 3 handling and direct weekly LCL consolidation from Ningbo.',
    },
    {
      provider: 'DHL Global Forwarding Oman',
      providerType: 'Global Freight Forwarder',
      website: 'https://www.dhl.com/om-en/home/global-forwarding.html',
      omanPresence: 'Muscat HQ, MCT Air Freight & Sohar Port desk',
      mode: 'Sea LCL / Air',
      service: 'DHL Ocean Connect LCL + Optional Air Split',
      indicativePrice: 136,
      currency: 'USD',
      priceBasis: 'W/M',
      priceType: 'Indicative market benchmark',
      estimatedTotal: 1620,
      transitDays: 21,
      contactEmail: null,
      sourceUrl: 'https://www.dhl.com/global-en/home/our-divisions/global-forwarding.html',
      confidence: 'high',
      score: 88,
      notes: 'Can quote both Sea LCL (all lines) and urgent Air Freight for non-DG Line 2 actuators.',
    },
    {
      provider: 'Maersk Logistics & Services Oman',
      providerType: 'Integrated Ocean Carrier',
      website: 'https://www.maersk.com',
      omanPresence: 'Muscat commercial office & Sohar terminal connectivity',
      mode: 'Sea 20ft FCL',
      service: '20ft Standard Container (Ningbo → Sohar + Inland Muscat)',
      indicativePrice: 1850,
      currency: 'USD',
      priceBasis: '20ft container',
      priceType: 'Spot indicative rate',
      estimatedTotal: 2290,
      transitDays: 19,
      contactEmail: 'oman.quotes@maersk.example',
      sourceUrl: 'https://www.maersk.com/instant-prices',
      confidence: 'medium',
      score: 85,
      notes: 'Dedicated container avoids LCL DG co-loading restrictions and reduces port deconsolidation time.',
    },
    {
      provider: 'Oman Air Cargo (via Forwarder)',
      providerType: 'Airline Carrier',
      website: 'https://cargo.omanair.com',
      omanPresence: 'Hub carrier at Muscat International Airport (MCT)',
      mode: 'Air Freight',
      service: 'General & DG Air Cargo (PVG/NGB truck → MCT)',
      indicativePrice: 4.35,
      currency: 'USD',
      priceBasis: 'kg',
      priceType: 'Indicative benchmark',
      estimatedTotal: 11250,
      transitDays: 5,
      contactEmail: 'cargo.sales@omanair.example',
      sourceUrl: 'https://cargo.omanair.com/en/our-network',
      confidence: 'low',
      score: 64,
      notes: 'Fastest transit to MCT, but total cost is ~6x ocean freight for full 2,470 kg payload.',
    },
  ],
  top3: [
    'Kuehne+Nagel Oman',
    'DHL Global Forwarding Oman',
    'Maersk Logistics & Services Oman',
  ],
  sources: [
    {
      title: 'Freightos Baltic Index & China–Middle East LCL Benchmarks',
      uri: 'https://fbx.freightos.com',
    },
    {
      title: 'SOHAR Port and Freezone — Liner Shipping Connectivity & Customs Guide',
      uri: 'https://www.soharportandfreezone.om',
    },
    {
      title: 'Royal Oman Police Directorate General of Customs — Bayan Clearance Portal',
      uri: 'https://www.customs.gov.om',
    },
    {
      title: 'Kuehne+Nagel Seaexplorer — Ningbo to Sohar Transit Schedules',
      uri: 'https://seaexplorer.com',
    },
  ],
  emails: [
    {
      provider: 'Kuehne+Nagel Oman',
      to: 'rfq.oman@kuehne-nagel.example',
      subject: 'RFQ: FOB Ningbo to Muscat (Oman) — 2,470 kg / 6.18 CBM (Includes Class 3 DG) — PO-MCT-2026-4418',
      body: `Dear Kuehne+Nagel Oman Freight Team,

We are inviting a formal freight quotation for an upcoming industrial procurement shipment from Ningbo, China to Muscat, Oman.

Shipment Summary:
- Reference PO: PO-MCT-2026-4418
- Supplier: Ningbo Beilun Fluid Systems Co., Ltd.
- Origin: Ningbo, China (FOB Ningbo)
- Destination: Muscat, Oman (via Port of Sohar + customs clearance & delivery to Muscat)
- Cargo Ready Date: 14 Dec 2026
- Total Weight / Volume: 2,470 kg | 6.18 CBM | 7 packages (crates & pallets)
- Dangerous Goods: Yes — Line 3 includes 6 drums (132 kg) of UN 1993, Class 3 calibration grease (SDS available upon request).

Please provide:
1. All-in Sea LCL (DG approved) quote to Muscat, including origin/destination THC, DG surcharges, Bayan customs clearance, and Sohar-to-Muscat trucking.
2. Alternative 20ft FCL quote for comparison given the Class 3 DG cargo.
3. Next sailing ETD from Ningbo, estimated transit time, and quote validity.

Kindly revert within 24 hours so we can finalize booking ahead of the supplier ready date.

Best regards,
Procurement Team — Muscat, Oman`,
      missingRecipient: false,
      gmailDraftId: 'r-8492019482716254109',
      draftError: null,
    },
    {
      provider: 'DHL Global Forwarding Oman',
      to: '',
      subject: 'RFQ: FOB Ningbo to Muscat (Oman) — Sea LCL & Optional Air Split — PO-MCT-2026-4418',
      body: `Dear DHL Global Forwarding Oman Team,

Please quote freight and Oman destination clearance for the shipment detailed below:

- Reference PO: PO-MCT-2026-4418
- Incoterm & Origin: FOB Ningbo, China
- Destination: Muscat, Oman
- Cargo Ready Date: 14 Dec 2026
- Cargo Details: 2,470 kg gross, 6.18 CBM across 7 packages (stainless steel gate valves, pneumatic actuators, gasket kits, plus 1 pallet / 132 kg Class 3 UN 1993 sealant).

We would appreciate pricing for:
1. Full shipment via Sea LCL (Ningbo → Sohar → Muscat) with IMDG Class 3 handling.
2. Optional Air Freight split for Line 2 only (680 kg / 1.63 CBM, non-DG pneumatic actuators) into MCT.

Please confirm transit times, DG documentation cut-off dates, and all Oman destination fees.

Best regards,
Procurement Team — Muscat, Oman`,
      missingRecipient: true,
      gmailDraftId: null,
      draftError: null,
    },
    {
      provider: 'Maersk Logistics & Services Oman',
      to: 'oman.quotes@maersk.example',
      subject: 'RFQ: 20ft FCL FOB Ningbo to Sohar / Muscat — PO-MCT-2026-4418 (Class 3 DG)',
      body: `Dear Maersk Oman Commercial Team,

We request a formal 20ft Standard FCL quotation from Ningbo, China to Muscat, Oman (via Port of Sohar) for industrial valve equipment:

- Reference PO: PO-MCT-2026-4418
- Origin / Incoterm: FOB Ningbo
- Ready Date: 14 Dec 2026
- Payload: 2,470 kg | 6.18 CBM | 7 packages
- DG Details: 132 kg UN 1993 (Class 3, Packing Group III) packed separately; SDS ready for carrier DG review.

Please itemize ocean freight, DG acceptance fee, Sohar terminal charges, Oman customs clearance, and bonded truck delivery to Muscat, along with earliest sailing and free detention/demurrage days in Sohar.

Best regards,
Procurement Team — Muscat, Oman`,
      missingRecipient: false,
      gmailDraftId: null,
      draftError: 'Gmail draft could not be saved automatically (mailbox token expired). Use Copy email to send manually.',
    },
  ],
};
