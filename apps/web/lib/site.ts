export const SITE_NAME = "Urban Drive Car Rental";
export const MAPS_LINK = "https://maps.app.goo.gl/FCrc3CaapPipkZgs8";
export const MAPS_EMBED = "https://www.google.com/maps?q=28.6889577,77.3570061&z=16&output=embed";

export const whatsappLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
