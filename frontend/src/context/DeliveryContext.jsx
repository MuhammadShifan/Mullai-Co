import React, { createContext, useContext, useState } from 'react';
import { THANJAVUR_PINCODES } from '../data/storeConfig';

const DeliveryContext = createContext(null);

export function DeliveryProvider({ children }) {
  const [pincode, setPincode] = useState('613001');
  const [deliveryType, setDeliveryType] = useState('home'); // 'home' | 'pickup'

  const checkPincode = (code) => {
    const cleaned = code.trim();
    const match = THANJAVUR_PINCODES.find((p) => p.pincode === cleaned);
    if (match) {
      setPincode(cleaned);
      return { valid: true, ...match };
    }
    return {
      valid: false,
      pincode: cleaned,
      area: 'Outside Thanjavur City Limits',
      serviceable: false,
      sameDay: false,
    };
  };

  const currentPincodeInfo =
    THANJAVUR_PINCODES.find((p) => p.pincode === pincode) || THANJAVUR_PINCODES[0];

  return (
    <DeliveryContext.Provider
      value={{
        pincode,
        setPincode,
        currentPincodeInfo,
        checkPincode,
        deliveryType,
        setDeliveryType,
      }}
    >
      {children}
    </DeliveryContext.Provider>
  );
}

export const useDelivery = () => {
  const ctx = useContext(DeliveryContext);
  if (!ctx) throw new Error('useDelivery must be used within DeliveryProvider');
  return ctx;
};

