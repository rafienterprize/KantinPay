"use client";

import React, { useEffect, useState } from "react";
import { useRive, useStateMachineInput, Layout, Fit, Alignment } from "@rive-app/react-canvas";

export interface TeddyAuthRiveProps {
  /** True when email/username field is focused */
  isChecking: boolean;
  /** Eye tracking value 0..100 based on text length */
  lookValue: number;
  /** True when password field is focused */
  isHandsUp: boolean;
  /** True when password visibility toggle is ON while password is focused */
  isPeeking: boolean;
  /** Incrementing counter to fire success celebration trigger */
  successCount: number;
  /** Incrementing counter to fire failure reaction trigger */
  failCount: number;
}

const STATE_MACHINE_NAME = "Login Machine";

export function TeddyAuthRive({
  isChecking,
  lookValue,
  isHandsUp,
  isPeeking,
  successCount,
  failCount,
}: TeddyAuthRiveProps) {
  const { rive, RiveComponent } = useRive({
    src: "/models/auth-teddy.riv",
    stateMachines: STATE_MACHINE_NAME,
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.BottomCenter,
    }),
  });

  const isFocusInput = useStateMachineInput(rive, STATE_MACHINE_NAME, "isFocus");
  const numLookInput = useStateMachineInput(rive, STATE_MACHINE_NAME, "numLook");
  const isPrivateFieldInput = useStateMachineInput(
    rive,
    STATE_MACHINE_NAME,
    "isPrivateField"
  );
  const isPrivateFieldShowInput = useStateMachineInput(
    rive,
    STATE_MACHINE_NAME,
    "isPrivateFieldShow"
  );
  const successTrigger = useStateMachineInput(
    rive,
    STATE_MACHINE_NAME,
    "successTrigger"
  );
  const failTrigger = useStateMachineInput(
    rive,
    STATE_MACHINE_NAME,
    "failTrigger"
  );

  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Track email focus (downward left-to-right eye tracking only on mobile where form sits below Teddy;
  // on desktop side-by-side layout keep Teddy facing forward cleanly)
  useEffect(() => {
    if (isFocusInput) {
      isFocusInput.value = isDesktop ? false : isChecking;
    }
  }, [isFocusInput, isChecking, isDesktop]);

  // Track eye look position while typing email (mobile vertical layout only)
  useEffect(() => {
    if (numLookInput && !isDesktop) {
      numLookInput.value = Math.max(0, Math.min(100, lookValue));
    }
  }, [numLookInput, lookValue, isDesktop]);

  // Cover eyes on password focus
  useEffect(() => {
    if (isPrivateFieldInput) {
      isPrivateFieldInput.value = isHandsUp;
    }
  }, [isPrivateFieldInput, isHandsUp]);

  // Peek through paws when password is visible
  useEffect(() => {
    if (isPrivateFieldShowInput) {
      isPrivateFieldShowInput.value = isHandsUp && isPeeking;
    }
  }, [isPrivateFieldShowInput, isHandsUp, isPeeking]);

  // Trigger happy celebration on login success:
  // Ensure paws are lowered first so Rive's Login Machine transitions cleanly into the success state.
  useEffect(() => {
    if (successCount <= 0 || !successTrigger) return;
    if (isPrivateFieldInput) isPrivateFieldInput.value = false;
    if (isPrivateFieldShowInput) isPrivateFieldShowInput.value = false;
    if (isFocusInput) isFocusInput.value = false;

    const timer = window.setTimeout(() => {
      successTrigger.fire();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [successCount, successTrigger, isPrivateFieldInput, isPrivateFieldShowInput, isFocusInput]);

  // Trigger sad shake on login failure:
  // Ensure paws are lowered first so failTrigger is never swallowed by Hands_up state.
  useEffect(() => {
    if (failCount <= 0 || !failTrigger) return;
    if (isPrivateFieldInput) isPrivateFieldInput.value = false;
    if (isPrivateFieldShowInput) isPrivateFieldShowInput.value = false;
    if (isFocusInput) isFocusInput.value = false;

    const timer = window.setTimeout(() => {
      failTrigger.fire();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [failCount, failTrigger, isPrivateFieldInput, isPrivateFieldShowInput, isFocusInput]);

  return (
    <div className="w-full h-full flex items-end justify-center select-none pointer-events-none overflow-hidden">
      <div className="w-full h-full origin-bottom scale-[1.35] sm:scale-[1.4] lg:scale-[1.45]">
        <RiveComponent className="w-full h-full" />
      </div>
    </div>
  );
}
