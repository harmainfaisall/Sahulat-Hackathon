import heroTechnicianImg from './images/hero-technician.jpg';
import acServiceImg from './images/service-ac.jpg';
import applianceServiceImg from './images/service-appliance.jpg';
import cleaningServiceImg from './images/service-cleaning.jpg';
import electricalServiceImg from './images/service-electrical.jpg';
import movingServiceImg from './images/service-moving.jpg';
import paintingServiceImg from './images/service-painting.jpg';
import plumbingServiceImg from './images/service-plumbing.jpg';
import wellnessServiceImg from './images/service-wellness.jpg';

export const EDITORIAL_IMAGES = {
  heroTechnician: heroTechnicianImg,
  ac: acServiceImg,
  appliance: applianceServiceImg,
  cleaning: cleaningServiceImg,
  electrical: electricalServiceImg,
  moving: movingServiceImg,
  painting: paintingServiceImg,
  plumbing: plumbingServiceImg,
  wellness: wellnessServiceImg,
} as const;

/**
 * Maps each service category strictly to its verified, service-accurate photograph.
 * Returns null for unrecognized custom categories so components render a clean
 * category-specific placeholder rather than an unrelated photograph.
 */
export function getVerifiedServiceImage(categoryName: string): string | null {
  const key = categoryName.trim().toLowerCase();
  if (key.includes('ac')) return acServiceImg;
  if (key.includes('clean')) return cleaningServiceImg;
  if (key.includes('beauty') || key.includes('wellness')) return wellnessServiceImg;
  if (key.includes('plumb')) return plumbingServiceImg;
  if (key.includes('electric')) return electricalServiceImg;
  if (key.includes('paint')) return paintingServiceImg;
  if (key.includes('appliance')) return applianceServiceImg;
  if (key.includes('moving')) return movingServiceImg;
  return null;
}

export function getServiceEditorialImage(categoryName: string): string {
  return getVerifiedServiceImage(categoryName) ?? acServiceImg;
}
