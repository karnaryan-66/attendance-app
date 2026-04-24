import React, { useEffect, useState } from "react";
import { auth, db } from "./firebase";
import { signOut } from "firebase/auth";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
} from "firebase/firestore";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState(null);

  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) await fetchUserData(currentUser.uid);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const fetchUserData = async (uid) => {
    const q = query(collection(db, "users"), where("uid", "==", uid));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      setUserData(snapshot.docs[0].data());
    }
  };

  const fetchAttendance = async (currentUser) => {
    const q = query(
      collection(db, "attendance"),
      where("userId", "==", currentUser.uid),
      where("date", "==", today)
    );

    const querySnapshot = await getDocs(q);
    setAttendance(querySnapshot.empty ? null : querySnapshot.docs[0].data());
  };

  useEffect(() => {
    if (user) fetchAttendance(user);
  }, [user]);

  // ✅ SAFE CHECK-IN (NO DUPLICATES)
  const handleCheckIn = async () => {
    if (!user) return;

    const q = query(
      collection(db, "attendance"),
      where("userId", "==", user.uid),
      where("date", "==", today)
    );

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      alert("Already checked in today");
      return;
    }

    await addDoc(collection(db, "attendance"), {
      userId: user.uid,
      date: today,
      checkIn: new Date().toISOString(),
      checkOut: "",
    });

    fetchAttendance(user);
  };

  const handleCheckOut = async () => {
    if (!user || !attendance) return;

    const q = query(
      collection(db, "attendance"),
      where("userId", "==", user.uid),
      where("date", "==", today)
    );

    const querySnapshot = await getDocs(q);
    const docRef = querySnapshot.docs[0].ref;

    await updateDoc(docRef, {
      checkOut: new Date().toISOString(),
    });

    fetchAttendance(user);
  };

  // ✅ HOURS
  const calculateHours = () => {
    if (!attendance?.checkIn || !attendance?.checkOut)
      return "0h 0m 0s";

    const inTime = new Date(attendance.checkIn);
    const outTime = new Date(attendance.checkOut);

    if (isNaN(inTime) || isNaN(outTime)) return "0h 0m 0s";

    const diff = outTime - inTime;

    const h = Math.floor(diff / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    return `${h}h ${m}m ${s}s`;
  };

  // ✅ STATUS
  const getStatus = () => {
    if (!attendance) return "🔴 Not Checked In";
    if (attendance.checkIn && !attendance.checkOut)
      return "🟡 Working";
    return "🟢 Completed";
  };

  if (loading)
    return (
      <div className="h-screen flex items-center justify-center">
        Loading...
      </div>
    );

  if (!user)
    return (
      <div className="h-screen flex items-center justify-center">
        Login again
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-300 via-purple-200 to-blue-200 p-4">

      <div className="max-w-md mx-auto bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl p-6">

        <h2 className="text-gray-600 text-sm">Welcome</h2>
        <h1 className="text-xl font-bold mb-2">
          {userData?.name || "User"}
        </h1>

        {userData?.role === "admin" && (
          <button
            onClick={() => (window.location.href = "/admin")}
            className="text-blue-600 underline text-sm mb-3"
          >
            Admin Panel →
          </button>
        )}

        <p className="text-gray-500 mb-4">📅 {today}</p>

        {/* STATUS */}
        <div className="bg-white p-4 rounded-xl mb-4 text-center shadow">
          <p className="text-gray-500 text-sm">Status</p>
          <p className="font-bold text-lg">{getStatus()}</p>
        </div>

        {/* TIME */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-green-100 p-3 rounded-xl text-center">
            <p className="text-sm">Check In</p>
            <p className="font-semibold">
              {attendance?.checkIn
                ? new Date(attendance.checkIn).toLocaleTimeString()
                : "--"}
            </p>
          </div>

          <div className="bg-red-100 p-3 rounded-xl text-center">
            <p className="text-sm">Check Out</p>
            <p className="font-semibold">
              {attendance?.checkOut
                ? new Date(attendance.checkOut).toLocaleTimeString()
                : "--"}
            </p>
          </div>
        </div>

        {/* HOURS */}
        <div className="bg-blue-100 p-3 rounded-xl text-center mb-4">
          <p className="text-sm">Working Hours</p>
          <p className="font-bold text-lg text-blue-700">
            {calculateHours()}
          </p>
        </div>

        {/* BUTTONS */}
        <div className="flex gap-2 mb-4">
          <button
            className="flex-1 bg-green-500 text-white py-2 rounded-xl hover:bg-green-600 disabled:bg-gray-300"
            onClick={handleCheckIn}
            disabled={attendance !== null}
          >
            {attendance ? "Already Checked In" : "Check In"}
          </button>

          <button
            className="flex-1 bg-red-500 text-white py-2 rounded-xl hover:bg-red-600 disabled:bg-gray-300"
            onClick={handleCheckOut}
            disabled={!attendance || attendance.checkOut}
          >
            {attendance?.checkOut ? "Completed" : "Check Out"}
          </button>
        </div>

        {/* 🔐 LOGOUT */}
        <button
          onClick={async () => {
            await signOut(auth);
            window.location.href = "/";
          }}
          className="w-full mb-6 text-red-600 underline text-sm"
        >
          Logout
        </button>

        {/* 📜 RULES */}
        <div className="bg-yellow-100 p-4 rounded-xl text-sm">
          <h3 className="font-bold mb-2">📜 कार्यालय नियमहरू</h3>

          <p className="font-semibold mb-1">🕒 समय (10:00 AM – 6:00 PM)</p>
          <ul className="list-disc pl-4 space-y-1 mb-3">
            <li><span className="text-green-600 font-semibold">10:00 भन्दा अघि</span> → उपस्थित</li>
            <li><span className="text-yellow-600 font-semibold">10:15 पछि</span> → ढिला</li>
            <li><span className="text-red-600 font-semibold">11:00 पछि</span> → आधा दिन</li>
            <li>Check-In नगरेमा → अनुपस्थित</li>
          </ul>

          <p className="font-semibold mb-1">⏱ काम समय</p>
          <ul className="list-disc pl-4 space-y-1 mb-3">
            <li>८ घण्टा → पूरा दिन</li>
            <li>८ घण्टा भन्दा कम → Half Day / कटौती</li>
          </ul>

          <p className="font-semibold mb-1">⚠️ असर</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Late → चेतावनी वा तलब कटौती</li>
            <li>Absent → तलब कटौती</li>
            <li>बारम्बार Late → कडा कारबाही</li>
          </ul>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;