"use client";
import { useState, useEffect } from "react";
import { Appbar } from "../../components/Appbar";
import RoleBasedLanding from "../../app/page";

export default function Page() {
  const [userRole, setUserRole] = useState(null);
  useEffect(() => {
    const validatorData = JSON.parse(localStorage.getItem("validatorSession"));
    console.log("context",validatorData);
    if (validatorData) {
      setUserRole("validator");
    } else if (localStorage.getItem("pendingUserRole") === "admin") {
      setUserRole("admin");
    }
  }, []);
  console.log("context",userRole)
  console.log("context",setUserRole)

  return (
    <>
      <Appbar setUserRole={setUserRole} />
      <RoleBasedLanding userRole={userRole} />
    </>
  );
}
