import React from 'react';
import { STORE_INFO } from '../../data/storeConfig';
import './LegalPage.css';

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: `${STORE_INFO.nameEn} collects only your name, mobile number, delivery address, and uploaded Grocery list photos solely to fulfill your Thanjavur grocery orders and provide WhatsApp order updates.`,
      },
      {
        heading: 'Data Protection',
        body: 'We never sell or share your personal phone number or address with third-party marketers. Payment details are processed through secure UPI/card gateways.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Wholesale Pricing & Stock Availability',
        body: 'All prices displayed are wholesale retail rates applicable for Thanjavur deliveries and Kollupettai Street store pickups. Grain and oil prices may reflect daily market revisions.',
      },
      {
        heading: 'Delivery Slots',
        body: `Free home delivery is available across serviceable Thanjavur pincodes for orders above ₹${STORE_INFO.freeDeliveryThreshold}. Store pickup is always free during ${STORE_INFO.timings}.`,
      },
    ],
  },
  refund: {
    title: 'Refund & Return Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Same-Day Replacement Guarantee',
        body: 'If any rice bag, dal pack, or oil bottle is damaged, leaked, or incorrect upon delivery, please message us on WhatsApp within 24 hours for an instant replacement or full refund.',
      },
      {
        heading: 'Sealed Pack Returns',
        body: 'Unopened branded grocery items can also be exchanged directly at our Kollupettai Street, Keelavasal counter with your order bill.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;

  return (
    <div className="container py-5 legal-page-container">
      <div className="mullai-card p-4 p-md-5 d-flex flex-column gap-4">
        <div className="border-bottom pb-3">
          <h1 className="h3 fw-bold text-maroon mb-1">{doc.title}</h1>
          <p className="small text-muted mb-0">
            {STORE_INFO.nameEn} ({STORE_INFO.nameTa}) • Last Updated: {doc.updated}
          </p>
        </div>

        <div className="d-flex flex-column gap-3">
          {doc.sections.map((sec) => (
            <div key={sec.heading}>
              <h2 className="h6 fw-bold text-dark mb-1">{sec.heading}</h2>
              <p className="small text-muted mb-0 legal-body-text">{sec.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
