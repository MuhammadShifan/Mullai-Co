import React from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import './ContactPage.css';

export default function ContactPage() {
  return (
    <div className="container-xl py-4 d-flex flex-column gap-4">
      <div>
        <span className="badge rounded-pill bg-gold text-uppercase mb-2">
          Visit Us in Thanjavur
        </span>
        <h1 className="h3 fw-bold text-maroon mb-1">
          {STORE_INFO.nameEn} ({STORE_INFO.nameTa}) — Store Info &amp; Contact
        </h1>
        <p className="small text-muted mb-0">{STORE_INFO.tagline}</p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="mullai-card p-4 d-flex flex-column gap-4 h-100">
            <h2 className="h5 fw-bold text-dark mb-0">Main Departmental Store</h2>

            <div className="d-flex flex-column gap-3 small">
              <div className="d-flex align-items-start gap-3">
                <MapPin size={19} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <p className="fw-bold text-dark mb-0">Address</p>
                  <p className="text-muted mb-0">{STORE_INFO.address}</p>
                </div>
              </div>

              <div className="d-flex align-items-start gap-3">
                <Clock size={19} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <p className="fw-bold text-dark mb-0">Store Timings</p>
                  <p className="text-muted mb-0">Open All 7 Days: {STORE_INFO.timings}</p>
                </div>
              </div>

              <div className="d-flex align-items-start gap-3">
                <Phone size={19} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <p className="fw-bold text-dark mb-0">Phone &amp; Order Desk</p>
                  <p className="text-muted mb-0">{STORE_INFO.phone}</p>
                </div>
              </div>

              <div className="d-flex align-items-start gap-3">
                <Mail size={19} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <p className="fw-bold text-dark mb-0">Email</p>
                  <p className="text-muted mb-0">{STORE_INFO.email}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
                'Vanakkam Mullai & Co! I need support with my grocery order.'
              )}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-leaf-green w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2 mt-auto"
            >
              <MessageCircle size={17} />
              Chat on WhatsApp Support
            </a>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="mullai-card p-3 h-100">
            <div className="contact-map-placeholder position-relative overflow-hidden rounded-4 border p-4 d-flex flex-column align-items-center justify-content-center text-center h-100">
              <iframe
                title="Mullai & Co Thanjavur Location Map"
                src="https://maps.google.com/maps?q=10.7886681,79.1430894&z=16&output=embed"
                loading="lazy"
                className="contact-map-bg-iframe"
              />
              <div className="contact-map-overlay" />

              <div className="position-relative contact-map-foreground d-flex flex-column align-items-center">
                <div className="contact-map-pin d-flex align-items-center justify-content-center mb-3 shadow-sm">
                  <MapPin size={28} />
                </div>
                <h3 className="h6 fw-bold text-dark">
                  Mullai &amp; Co
                </h3>
                <p className="small text-muted contact-map-copy mb-3">
                  Kollupettai Street, Keelavasal, Thanjavur - 613001
                </p>
                <a
                  href="https://www.google.com/maps/@10.7886681,79.1430894,66a,75y,346.34h,93.92t/data=!3m7!1e1!3m5!1sLse2jgGxZY28BhK6TfyKQA!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D-3.9157304774923034%26panoid%3DLse2jgGxZY28BhK6TfyKQA%26yaw%3D346.3373935021164!7i16384!8i8192?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-maroon btn-sm rounded-3 px-4 py-2"
                >
                  Open in Google Maps →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
