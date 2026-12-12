import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";

interface BookingBarcodeProps {
  value: string;
}

export function BookingBarcode({ value }: BookingBarcodeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }

    svg.replaceChildren();
    setErrorMessage("");

    if (!value.trim()) {
      setErrorMessage("Barcode unavailable: booking ID is missing.");
      return;
    }

    try {
      JsBarcode(svg, value, {
        format: "CODE128",
        displayValue: false,
        height: 48,
        width: 1.3,
        margin: 4,
        background: "#ffffff",
        lineColor: "#111827",
      });
    } catch (error) {
      console.error("Could not render the booking barcode:", error);
      setErrorMessage("Barcode could not be generated for this booking.");
    }
  }, [value]);

  return (
    <div>
      <svg
        ref={svgRef}
        aria-label="Code 128 booking barcode"
        className={
          errorMessage
            ? "hidden"
            : "mx-auto block h-auto w-full max-w-[420px]"
        }
        role="img"
      />
      {errorMessage && (
        <p className="text-xs text-rose-700" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
