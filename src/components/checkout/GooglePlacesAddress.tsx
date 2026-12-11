"use client";
import { useEffect, useRef } from "react";

type SelectedAddress = { address: string; city: string; state: string; postalCode: string; latitude?: number; longitude?: number };
type Props = { onSelect: (value: SelectedAddress) => void };

declare global {
  interface Window { google?: any; __rebuyzGooglePlacesPromise?: Promise<any>; __rebuyzGooglePlacesCallback?: () => void; }
}

function loadPlaces(apiKey: string): Promise<any> {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (window.__rebuyzGooglePlacesPromise) return window.__rebuyzGooglePlacesPromise;
  window.__rebuyzGooglePlacesPromise = new Promise((resolve, reject) => {
    const callbackName = "__rebuyzGooglePlacesCallback";
    window.__rebuyzGooglePlacesCallback = () => resolve(window.google.maps);
    const existing = document.querySelector<HTMLScriptElement>('script[data-rebuyz-google-places="true"]');
    if (existing) {
      existing.addEventListener("error", () => reject(new Error("Google Places could not load.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.dataset.rebuyzGooglePlaces = "true";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=places&callback=${callbackName}`;
    script.onerror = () => reject(new Error("Google Places could not load. Check the API key and enabled APIs."));
    document.head.appendChild(script);
  });
  return window.__rebuyzGooglePlacesPromise;
}

export function GooglePlacesAddress({ onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || !hostRef.current) return;
    let active = true;
    let widget: any;
    loadPlaces(apiKey).then(async (maps) => {
      if (!active || !hostRef.current) return;
      const places = await maps.importLibrary("places");
      if (!active || !hostRef.current) return;
      widget = new places.PlaceAutocompleteElement({ includedRegionCodes: ["in"] });
      widget.placeholder = "Search house, street, area or landmark";
      widget.style.width = "100%";
      widget.style.minHeight = "48px";
      widget.style.setProperty("--gmpx-color-surface", "#ffffff");
      widget.style.setProperty("--gmpx-font-family", "inherit");
      widget.addEventListener("gmp-select", async (event: any) => {
        try {
          const place = event.placePrediction.toPlace();
          await place.fetchFields({ fields: ["formattedAddress", "addressComponents", "location"] });
          const components = place.addressComponents || [];
          const get = (type: string) => components.find((part: any) => part.types?.includes(type))?.longText || "";
          const city = get("locality") || get("postal_town") || get("administrative_area_level_2");
          const state = get("administrative_area_level_1");
          const postalCode = get("postal_code");
          onSelect({
            address: place.formattedAddress || "",
            city,
            state,
            postalCode,
            latitude: place.location?.lat?.(),
            longitude: place.location?.lng?.(),
          });
        } catch {
          // Manual address entry remains available if Google cannot return details.
        }
      });
      hostRef.current.appendChild(widget);
    }).catch(() => {
      // Keep the normal address form usable when the Places API is not configured.
    });
    return () => { active = false; widget?.remove?.(); };
  }, [onSelect]);

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) return <p className="text-xs text-slate-500">Add a Google Maps API key to enable address suggestions. You can still enter your address manually.</p>;
  return <div ref={hostRef} className="min-h-12 w-full" aria-label="Google address search" />;
}
