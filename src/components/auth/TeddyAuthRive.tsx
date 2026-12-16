"use client";

import React, { useEffect } from "react";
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

  // Track email focus
  useEffect(() => {
    if (isFocusInput) {
      isFocusInput.value = isChecking;
    }
  }, [isFocusInput, isChecking]);

  // Track eye look position while typing email
  useEffect(() => {
    if (numLookInput) {
      numLookInput.value = Math.max(0, Math.min(100, lookValue));
    }
  }, [numLookInput, lookValue]);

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

  // Trigger happy celebration on login success
  useEffect(() => {
    if (successCount > 0 && successTrigger) {
      successTrigger.fire();
    }
  }, [successCount, successTrigger]);

  // Trigger sad shake on login failure
  useEffect(() => {
    if (failCount > 0 && failTrigger) {
      failTrigger.fire();
    }
  }, [failCount, failTrigger]);

  return (
    <div className="w-full h-full flex items-end justify-center select-none pointer-events-none overflow-hidden">
      <div className="w-full h-full origin-bottom scale-[1.35] sm:scale-[1.4] lg:scale-[1.45]">
        <RiveComponent className="w-full h-full" />
      </div>
    </div>
  );
}
