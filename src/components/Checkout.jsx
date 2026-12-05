import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import PrimaryBtn6 from "./PrimaryBtn6";
import BackButton from "./BackButton";
import { plan_data } from "../lib/planData.js";
import toast from "react-hot-toast";
import gsap from "gsap";

function Checkout() {
  const [discount, setDiscount] = useState(0);
  const [yearlyBilling, setYearlyBilling] = useState(false);
  const btnCheckout = "Checkout";
  const [loading, setLoading] = useState(null);
  const { state } = useLocation();
  const subtotalRef = useRef(null);
  const discountRef = useRef(null);
  const totalRef = useRef(null);
  const currentSubtotalRef = useRef(0);
  const currentDiscountRef = useRef(0);
  const currentTotalRef = useRef(0);
  const selectedPlan =
    plan_data.find((plan) => plan.id === state?.planId) ?? plan_data[0];
  const selectedPlanPrice = `R ${Number(selectedPlan.price)
    .toFixed(2)
    .replace(".", ",")}`;
  const subtotalValue = Number(
    discount ? selectedPlan.annualPrice : selectedPlan.price,
  );
  const totalValue = subtotalValue;
  const subtotalText = discount
    ? `R ${selectedPlan.annualPrice}`
    : selectedPlanPrice;
  const totalText = subtotalText;

  useEffect(() => {
    const counters = [
      {
        element: subtotalRef.current,
        current: currentSubtotalRef,
        target: subtotalValue,
        separator: yearlyBilling ? "." : ",",
        finalText: subtotalText,
      },
      {
        element: discountRef.current,
        current: currentDiscountRef,
        target: discount,
        separator: ".",
        finalText: `R ${discount.toFixed(2)}`,
      },
      {
        element: totalRef.current,
        current: currentTotalRef,
        target: totalValue,
        separator: yearlyBilling ? "." : ",",
        finalText: totalText,
      },
    ];
    const tweens = counters.map(
      ({ element, current, target, separator, finalText }) => {
        if (!element) return null;

        const counter = { value: current.current };
        return gsap.to(counter, {
          value: target,
          duration: 0.8,
          ease: "power2.out",
          onUpdate: () => {
            current.current = counter.value;
            element.textContent = `R ${counter.value
              .toFixed(2)
              .replace(".", separator)}`;
          },
          onComplete: () => {
            current.current = target;
            element.textContent = finalText;
          },
        });
      },
    );

    return () => tweens.forEach((tween) => tween?.kill());
  }, [
    discount,
    selectedPlan.annualPrice,
    selectedPlan.price,
    subtotalText,
    subtotalValue,
    totalText,
    totalValue,
    yearlyBilling,
  ]);

  const handleCheckout = () => {
    setLoading(true);
    toast.success("Proccesing payment...")
    setTimeout(() => {
      setLoading(false);
    }, 3000);
  };

  
  const handleDiscountChange = (value) => {
    const discountAmount = Number(selectedPlan.price * 12) * (27.75 / 100);
    setYearlyBilling(value);
    value ? setDiscount(discountAmount) : setDiscount(0);
    toast.custom(
      (t) => (
        <div
          role="status"
          className={`${
            t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
          } transition-all duration-200 max-w-md w-full rounded-xl border border-white/10 border-l-4 ${
            value ? "border-l-[#00FF9D]" : "border-l-[#AFAFAF]"
          } bg-[#221436] p-4 text-white shadow-lg`}
        >
          <div className="flex items-start gap-3">
            <i
              aria-hidden="true"
              className={`fa-solid ${
                value ? "fa-circle-check text-[#00FF9D]" : "fa-calendar text-[#AFAFAF]"
              } mt-0.5`}
            />
            <div className="flex-1 text-sm leading-relaxed">
              <p className="mb-0.5 font-semibold">
                {value ? "Yearly billing enabled" : "Monthly billing selected"}
              </p>
              <p className="text-white/75">
                {value
                  ? `Discount of R ${discountAmount.toFixed(2)} applied. Billed yearly at R ${selectedPlan.annualPrice}.`
                  : "The annual discount has been removed."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-white/60 transition-colors hover:text-white"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
        </div>
      ),
      { duration: 7000 },
    );
  };

  return (
    <div className="w-full min-h-screen overflow-y-auto bg-[#0E0019]/96 px-5 py-8 sm:px-10">
      <div className="flex justify-between items-center">
        <BackButton
          className="group inline-flex items-center gap-1 text-white"
        >
          <i className="fa-solid fa-chevron-left text-[14px] transition-transform group-hover:-translate-x-1 group-focus:-translate-x-1" />
          <span className="font-['Rajdhani'] text-[16px] leading-5">Back</span>
        </BackButton>
        <Link to="/Help" className="inline-flex items-center gap-1 text-white">
          <span className="font-['Rajdhani'] text-[16px] leading-5 underline underline-offset-4">
            Need Help?
          </span>
        </Link>
      </div>
      <div className="flex flex-col items-center py-11 gap-3.5 ">
        <div className="flex items-center justify-between w-full px-3">
          <p className="text-md text-white font-['Raleway'] not-italic font-nomarl text-base">
            Your Plan
          </p>
          <p className="text-md text-white font-['Raleway'] not-italic font-thin text-base">
            Checkout
          </p>
          <p className="text-md text-white font-['Raleway'] not-italic font-thin text-base">
            Complete
          </p>
        </div>
        <div className="flex items-center gap-3 justify-center w-full px-8">
          <div className="bg-[#C9ADFF] h-11.75 aspect-square rounded-[20px] flex items-center justify-center">
            <p className="text-md text-[#0E0019] font-['Raleway'] not-italic font-nomarl">
              1
            </p>
          </div>
          <div className="h-0.5 bg-[#433653] w-full rounded-2xl"></div>
          <div className="bg-[#433653] h-11.75 aspect-square rounded-[20px] flex items-center justify-center">
            <p className="text-md text-[#BFB5CD] font-['Raleway'] not-italic font-nomarl">
              2
            </p>
          </div>
          <div className="h-0.5 bg-[#433653] w-full rounded-2xl"></div>
          <div className="bg-[#433653] h-11.75 aspect-square rounded-[20px] flex items-center justify-center">
            <p className="text-md text-[#BFB5CD] font-['Raleway'] not-italic font-nomarl">
              3
            </p>
          </div>
        </div>
      </div>
      <div className="rounded-[15px] bg-linear-to-r from-[#00FF9D]/36 to-[#0368FF]/95 p-0.5 shadow-2xl md:max-w-[40%] md:mx-auto shadow-black">
        <div className="flex justify-center flex-col rounded-[15px] bg-[#221436] px-5.5 py-3.5 gap-3">
          <div className="flex flex-col">
            <h4 className="text-[#AFAFAF] text-[18px] family-['Rajdhani'] font-bold">
              R {selectedPlan.price}/<span className="text-[8px]">Month</span>
            </h4>
            <h1
              className={`text-[34px] family-['Poppins'] font-black leading-7 pb-2 ${selectedPlan.titleGradient} bg-clip-text text-transparent h-fit`}
            >
              {selectedPlan.name} <br /> plan
            </h1>
            <p className="fontRaleway family-['Raleway'] font-thin tracking text-[12px] leading-3 text-[#e3e3e3] max-w-50">
              {selectedPlan.description}
            </p>
          </div>

          <div className="w-full flex flex-col gap-0.5 ">
            <div className=" w-full rounded-tl-[15px] rounded-tr-[15px] bg-[#000000]/40 px-3 py-5">
              <div className="flex justify-between">
                <p className="text-white text-[14px] family-['Rajdhani'] font-semibold">
                  {selectedPlan.name} Plan
                </p>
                <p className="text-white text-[14px] family-['Rajdhani'] font-semibold">
                  {selectedPlanPrice}
                </p>
              </div>
              <p className="fontRaleway family-['Raleway'] font-thin tracking text-[12px] leading-3 text-[#e3e3e3] mt-0.75">
                Billed monthly
              </p>
            </div>
            {selectedPlan.annualPrice && (
              <div className="w-full rounded-bl-[15px] rounded-br-[15px] bg-[#000000]/30 shadow-md shadow-black/50 px-3 py-5">
                <div className="flex justify-between items-center">
                  <div className="flex gap-2.5 items-center">
                    <label className="items-center cursor-pointer select-none">
                      <input type="checkbox" checked={yearlyBilling} onChange={(e) => handleDiscountChange(e.target.checked)} className="sr-only peer" />
                      <div
                        className="relative w-9 h-5 bg-transparent rounded-full peer ring-1 ring-white peer-focus:ring-1 peer-focus:ring-white/50
                    peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:content-[''] 
                    after:absolute after:top-0.5 after:inset-s-0.5 after:bg-white/90 after:rounded-full 
                    after:h-4 after:w-4 after:transition-all after:duration-300 peer-checked:bg-white/50"
                      ></div>
                    </label>
                    <div className="bg-white rounded-[5px] h-5.5 px-2 grid items-center">
                      <p className="text-[8px] family-['Rajdhani'] font-semibold text-[#000000]">
                        Save R{selectedPlan.annualSavings}
                      </p>
                    </div>
                    <p className="text-[8px] family-['Rajdhani'] w-20 font-semibold text-white">
                      with annual billing
                    </p>
                  </div>
                  <p className="text-[11px] family-['Rajdhani'] w-full text-right font-semibold text-white">
                    R {selectedPlan.annualPrice}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <p className="text-[14px] font-['Raleway'] font-normal text-white">
                  Subtotal
                </p>
                <p
                  ref={subtotalRef}
                  className="text-[14px] font-['Raleway'] font-normal text-white"
                >
                  {subtotalText}
                </p>
              </div>
              <div className="h-0.5 w-full bg-white/10"></div>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <p className="text-[14px] font-['Raleway'] font-normal text-white">
                  Discount
                </p>
                <p
                  ref={discountRef}
                  className="text-[14px] font-['Raleway'] font-normal text-white"
                >
                  {`R ${discount.toFixed(2)}`}
                </p>
              </div>
              <div className="h-0.5 w-full bg-white/10"></div>
            </div>
            <div className="flex flex-col gap-4 mb-10">
              <div className="flex justify-between items-center">
                <p className="text-[14px] font-['Raleway'] font-normal text-white">
                  Total
                </p>
                <p
                  ref={totalRef}
                  className="text-[14px] font-['Raleway'] font-normal text-white"
                >
                  {totalText}
                </p>
              </div>
            </div>
          </div>
          <div className="mx-auto">
            <PrimaryBtn6
              type={"button"}
              onClick={handleCheckout}
              btnCheckout={btnCheckout}
              loading={loading}
            />
          </div>
        </div>
      </div>
      <div className="mt-20">
        <p className="text-center font-['Rajdhani'] text-xs font-normal leading-3.75 text-white mt-auto">
          Powered by Scheme Manager Pro® <br />
          <Link to={"/Privacy"}>
            <span className="underline">Privacy</span>
          </Link>{" "}
          and{" "}
          <Link to={"/Terms_and_Conditions"}>
            <span className="underline">Terms & Conditions</span>
          </Link>{" "}
          are applied
        </p>
      </div>
    </div>
  );
}

export default Checkout;
