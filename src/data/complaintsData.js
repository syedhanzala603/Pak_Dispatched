export const COMPLAINT_CATEGORIES = [
  'Website / Technical Issue',
  'Account / Login Problem',
  'Load / Shipment Issue',
  'Carrier / Shipper Issue',
  'Payment / Billing Issue',
  'Verification Issue',
  'Other',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High'];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Waiting for User',
  'Resolved',
  'Closed',
];

export function buildInitialComplaintsForUser({
  userId,
  accountType,
  userName,
  organizationName,
}) {
  const safeName = userName || (accountType === 'carrier' ? 'Carrier Partner' : 'Shipper User');
  const safeOrg =
    organizationName ||
    (accountType === 'carrier' ? 'Al-Madina Freight Carriers' : 'Indus Manufacturing (Pvt) Ltd');

  if (accountType === 'carrier') {
    return [
      {
        id: 'CMP-2604',
        userId,
        accountType: 'carrier',
        submittedBy: safeName,
        organizationName: safeOrg,
        category: 'Load / Shipment Issue',
        subject: 'Loading gate wait time exceeded 4 hours at Kot Lakhpat depot',
        description:
          'Our 10-Wheeler Mazda (LHR-8841) arrived at 08:00 AM sharp for LD-9405, but warehouse bay clearance took over four hours due to pallet repacking. Requesting detention note logging for this booking.',
        relatedShipmentId: 'LD-9405',
        priority: 'High',
        status: 'In Progress',
        submittedAt: '2026-11-27 · 14:20 PKT',
        attachment: null,
        timeline: [
          {
            status: 'Submitted',
            time: '2026-11-27 · 14:20 PKT',
            note: 'Carrier complaint logged via Pak Dispatched Support Center (Demo).',
          },
          {
            status: 'Under Review',
            time: '2026-11-27 · 15:05 PKT',
            note: 'Sample dispatch coordinator reviewed pickup arrival logs for LD-9405.',
          },
          {
            status: 'In Progress',
            time: '2026-11-27 · 16:40 PKT',
            note: 'Awaiting shipper dock gate stamp verification in demo workflow.',
          },
        ],
        replies: [
          {
            id: 'REP-C-1',
            senderType: 'support',
            senderName: 'Support Coordinator (Demo)',
            time: '2026-11-27 · 15:05 PKT',
            message:
              'Thank you for flagging the bay delay on LD-9405. We have recorded your driver gate-in timestamp and are verifying the loading bay schedule with the shipper contact.',
          },
          {
            id: 'REP-C-2',
            senderType: 'support',
            senderName: 'Support Coordinator (Demo)',
            time: '2026-11-27 · 16:40 PKT',
            message:
              'If your driver has a stamped gate-pass photo from Kot Lakhpat, please attach or note the slip reference below so it stays linked to your booking record.',
          },
        ],
      },
      {
        id: 'CMP-2601',
        userId,
        accountType: 'carrier',
        submittedBy: safeName,
        organizationName: safeOrg,
        category: 'Payment / Billing Issue',
        subject: 'Fuel surcharge adjustment inquiry on Faisalabad–Karachi corridor',
        description:
          'Following the recent M-5 toll revision, we want to confirm whether agreed bid amounts on CBID-698 include updated axle toll receipts or should be itemized separately on bilty settlement.',
        relatedShipmentId: 'LD-9504',
        priority: 'Medium',
        status: 'Waiting for User',
        submittedAt: '2026-11-25 · 11:10 PKT',
        attachment: null,
        timeline: [
          {
            status: 'Submitted',
            time: '2026-11-25 · 11:10 PKT',
            note: 'Billing clarification submitted for LD-9504.',
          },
          {
            status: 'Under Review',
            time: '2026-11-25 · 12:30 PKT',
            note: 'Reviewed standard Pak Dispatched corridor tariff guidelines.',
          },
          {
            status: 'Waiting for User',
            time: '2026-11-25 · 17:15 PKT',
            note: 'Requested confirmation of whether bid CBID-698 was submitted all-inclusive.',
          },
        ],
        replies: [
          {
            id: 'REP-C-3',
            senderType: 'support',
            senderName: 'Billing Support Desk (Demo)',
            time: '2026-11-25 · 17:15 PKT',
            message:
              'Standard Pak Dispatched carrier bids are inclusive of highway tolls unless noted in your bid message. Could you confirm if you want us to log an addendum note on CBID-698?',
          },
        ],
      },
      {
        id: 'CMP-2589',
        userId,
        accountType: 'carrier',
        submittedBy: safeName,
        organizationName: safeOrg,
        category: 'Verification Issue',
        subject: 'HTV license renewal update for fleet vehicle LHR-8841',
        description:
          'Uploaded updated HTV driver license validity through 2030 for Asif Ali Baloch so our 40ft High-Cube unit remains verified for priority textile loads.',
        relatedShipmentId: '',
        priority: 'Low',
        status: 'Resolved',
        submittedAt: '2026-11-21 · 09:45 PKT',
        attachment: null,
        timeline: [
          {
            status: 'Submitted',
            time: '2026-11-21 · 09:45 PKT',
            note: 'Fleet compliance update submitted.',
          },
          {
            status: 'Under Review',
            time: '2026-11-21 · 10:20 PKT',
            note: 'License expiration date checked in demo profile.',
          },
          {
            status: 'Resolved',
            time: '2026-11-21 · 13:05 PKT',
            note: 'Fleet roster updated with HTV Valid · 2030 status.',
          },
        ],
        replies: [
          {
            id: 'REP-C-4',
            senderType: 'support',
            senderName: 'Fleet Compliance Team (Demo)',
            time: '2026-11-21 · 13:05 PKT',
            message:
              'Your driver compliance update has been recorded in this demo workspace. LHR-8841 remains eligible for all container corridors.',
          },
        ],
      },
    ];
  }

  return [
    {
      id: 'CMP-1408',
      userId,
      accountType: 'shipper',
      submittedBy: safeName,
      organizationName: safeOrg,
      category: 'Load / Shipment Issue',
      subject: 'Delayed M-2 checkpoint update for consignment LD-9405',
      description:
        'Consignment LD-9405 departed Lahore at 09:30 AM bound for Islamabad I-10, and our receiving warehouse needs an updated arrival window past Kallar Kahar interchange.',
      relatedShipmentId: 'LD-9405',
      priority: 'High',
      status: 'In Progress',
      submittedAt: '2026-11-27 · 15:10 PKT',
      attachment: null,
      timeline: [
        {
          status: 'Submitted',
          time: '2026-11-27 · 15:10 PKT',
          note: 'Shipper support ticket created for LD-9405.',
        },
        {
          status: 'Under Review',
          time: '2026-11-27 · 15:35 PKT',
          note: 'Ticket assigned to North Corridor support desk (Demo).',
        },
        {
          status: 'In Progress',
          time: '2026-11-27 · 16:15 PKT',
          note: 'Coordinating ETA confirmation with assigned carrier dispatch.',
        },
      ],
      replies: [
        {
          id: 'REP-S-1',
          senderType: 'support',
          senderName: 'Corridor Support Desk (Demo)',
          time: '2026-11-27 · 16:15 PKT',
          message:
            'We checked the latest dispatch log for LD-9405. Al-Madina Freight Carriers cleared Kallar Kahar M-2 Interchange on schedule and estimates unloading at I-10 around 17:30 PKT.',
        },
      ],
    },
    {
      id: 'CMP-1403',
      userId,
      accountType: 'shipper',
      submittedBy: safeName,
      organizationName: safeOrg,
      category: 'Payment / Billing Issue',
      subject: 'Digital bilty invoice copy missing NTN line for LD-9390',
      description:
        'Our accounts team requires the company NTN reference printed on the archived bilty settlement summary for Hyderabad to Karachi steel delivery LD-9390.',
      relatedShipmentId: 'LD-9390',
      priority: 'Medium',
      status: 'Waiting for User',
      submittedAt: '2026-11-24 · 10:30 PKT',
      attachment: null,
      timeline: [
        {
          status: 'Submitted',
          time: '2026-11-24 · 10:30 PKT',
          note: 'Billing documentation request submitted.',
        },
        {
          status: 'Under Review',
          time: '2026-11-24 · 12:00 PKT',
          note: 'Reviewed archived POD record BLT-77410.',
        },
        {
          status: 'Waiting for User',
          time: '2026-11-24 · 14:45 PKT',
          note: 'Awaiting your preferred 7-digit NTN number for demo record update.',
        },
      ],
      replies: [
        {
          id: 'REP-S-2',
          senderType: 'support',
          senderName: 'Accounts & Bilty Desk (Demo)',
          time: '2026-11-24 · 14:45 PKT',
          message:
            'Please reply with the NTN reference you would like attached to LD-9390 in this demo workspace so we can mark the documentation request complete.',
        },
      ],
    },
    {
      id: 'CMP-1394',
      userId,
      accountType: 'shipper',
      submittedBy: safeName,
      organizationName: safeOrg,
      category: 'Website / Technical Issue',
      subject: 'Clarification on uploading multiple cargo photos on Post a Load',
      description:
        'When posting LD-9384 we wanted to attach both pallet strapping and cold-chain thermometer photos before accepting carrier bids.',
      relatedShipmentId: 'LD-9384',
      priority: 'Low',
      status: 'Resolved',
      submittedAt: '2026-11-20 · 09:15 PKT',
      attachment: null,
      timeline: [
        {
          status: 'Submitted',
          time: '2026-11-20 · 09:15 PKT',
          note: 'Technical inquiry logged.',
        },
        {
          status: 'Under Review',
          time: '2026-11-20 · 10:00 PKT',
          note: 'Reviewed Post a Load upload component specifications.',
        },
        {
          status: 'Resolved',
          time: '2026-11-20 · 11:30 PKT',
          note: 'Provided guidance on single primary cargo image upload.',
        },
      ],
      replies: [
        {
          id: 'REP-S-3',
          senderType: 'support',
          senderName: 'Product Support (Demo)',
          time: '2026-11-20 · 11:30 PKT',
          message:
            'In the current frontend build, Post a Load accepts one primary cargo photo preview. You can also attach additional documentation or screenshots directly inside Complaints & Support.',
        },
      ],
    },
  ];
}
