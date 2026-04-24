import React, { useEffect, useState } from "react";
import { db } from "./firebase";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";

function Admin() {
  const [selectedDate, setSelectedDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [records, setRecords] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [newCheckIn, setNewCheckIn] = useState("");
  const [newCheckOut, setNewCheckOut] = useState("");

  // ✅ FIXED DATE (LOCAL TIMEZONE)
  const today = new Date().toLocaleDateString("en-CA");

  const fetchAllAttendance = async () => {
    const attendanceSnap = await getDocs(collection(db, "attendance"));
    const usersSnap = await getDocs(collection(db, "users"));

    const usersMap = {};

    usersSnap.forEach((doc) => {
      const data = doc.data();
      usersMap[data.uid] = data;
    });

    // ✅ FIXED DATE NORMALIZATION
    const data = attendanceSnap.docs.map((doc) => {
      const att = doc.data();

      let formattedDate = att.date;

      if (att.date) {
        const d = new Date(att.date);
        if (!isNaN(d)) {
          formattedDate = d.toLocaleDateString("en-CA");
        }
      }

      return {
        id: doc.id,
        ...att,
        date: formattedDate,
        userInfo: usersMap[att.userId] || null,
      };
    });

    data.sort((a, b) => new Date(b.checkIn) - new Date(a.checkIn));
setRecords(data);
  };

  useEffect(() => {
    fetchAllAttendance();
  }, []);

  // ✅ SAFE HOURS CALCULATION
  const calculateHours = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return "0h 0m 0s";

    const inTime = new Date(checkIn);
    const outTime = new Date(checkOut);

    if (isNaN(inTime) || isNaN(outTime)) return "0h 0m 0s";

    const diffMs = outTime - inTime;

    const h = Math.floor(diffMs / (1000 * 60 * 60));
    const m = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diffMs % (1000 * 60)) / 1000);

    return `${h}h ${m}m ${s}s`;
  };

  // ✅ STATUS
  const getStatus = (item) => {
    if (!item.checkIn) return "🔴 Not Checked In";
    if (item.checkIn && !item.checkOut) return "🟡 Working";
    return "🟢 Completed";
  };

  // ✅ FIXED STATS
  const getStats = () => {
    const todayData = records.filter((item) => item.date === today);

    const totalEmployees = todayData.length;
    const completed = todayData.filter(
      (item) => item.checkIn && item.checkOut
    ).length;
    const working = todayData.filter(
      (item) => item.checkIn && !item.checkOut
    ).length;

    let totalHours = 0;

    todayData.forEach((item) => {
      if (item.checkIn && item.checkOut) {
        const inTime = new Date(item.checkIn);
        const outTime = new Date(item.checkOut);

        if (!isNaN(inTime) && !isNaN(outTime)) {
          totalHours += (outTime - inTime) / (1000 * 60 * 60);
        }
      }
    });

    return {
      totalEmployees,
      completed,
      working,
      totalHours: totalHours.toFixed(2),
    };
  };

  const stats = getStats();

  // ✅ EDIT START
  const startEdit = (item) => {
    setEditingId(item.id);

    // convert ISO → input format
    const formatInput = (date) => {
      if (!date) return "";
      const d = new Date(date);
      return isNaN(d) ? "" : d.toISOString().slice(0, 16);
    };

    setNewCheckIn(formatInput(item.checkIn));
    setNewCheckOut(formatInput(item.checkOut));
  };

  // ✅ SAVE EDIT
  const saveEdit = async (id) => {
    const docRef = doc(db, "attendance", id);

    await updateDoc(docRef, {
      checkIn: newCheckIn ? new Date(newCheckIn).toISOString() : "",
      checkOut: newCheckOut ? new Date(newCheckOut).toISOString() : "",
    });

    setEditingId(null);
    fetchAllAttendance();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-200 to-gray-100 p-6">
      
      <h1 className="text-3xl font-bold text-center mb-4">
        Admin Dashboard
      </h1>

      {/* REFRESH */}
      <div className="text-center mb-4">
        <button
          onClick={fetchAllAttendance}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
        >
          Refresh Data
        </button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl shadow">
          <p className="text-gray-500 text-sm">Employees Today</p>
          <h2 className="text-xl font-bold">{stats.totalEmployees}</h2>
        </div>

        <div className="bg-green-100 p-4 rounded-xl shadow">
          <p className="text-gray-500 text-sm">Completed</p>
          <h2 className="text-xl font-bold">{stats.completed}</h2>
        </div>

        <div className="bg-yellow-100 p-4 rounded-xl shadow">
          <p className="text-gray-500 text-sm">Working</p>
          <h2 className="text-xl font-bold">{stats.working}</h2>
        </div>

        <div className="bg-blue-100 p-4 rounded-xl shadow">
          <p className="text-gray-500 text-sm">Total Hours</p>
          <h2 className="text-xl font-bold">{stats.totalHours}h</h2>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="p-2 rounded border"
        />

        <input
          type="text"
          placeholder="Search employee..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 rounded border flex-1"
        />
      </div>

      {/* RECORDS */}
      <div className="grid gap-4">
        {records
          .filter((item) =>
            selectedDate ? item.date === selectedDate : true
          )
          .filter((item) =>
            item.userInfo?.name
              ?.toLowerCase()
              .includes(searchTerm.toLowerCase())
          )
          .map((item) => (
            <div
              key={item.id}
              className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-lg font-semibold">
                    {item.userInfo?.name || "Unknown"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {item.userInfo?.phone}
                  </p>
                </div>

                <button
                  onClick={() => startEdit(item)}
                  className="text-sm bg-black text-white px-3 py-1 rounded"
                >
                  Edit
                </button>
              </div>

              <p className="mt-2 text-gray-600">📅 {item.date}</p>

              <p className="mt-1 text-sm font-semibold">
                {getStatus(item)}
              </p>

              {editingId === item.id ? (
                <div className="mt-3">
                  <input
                    type="datetime-local"
                    className="border p-2 rounded mr-2"
                    value={newCheckIn}
                    onChange={(e) => setNewCheckIn(e.target.value)}
                  />
                  <input
                    type="datetime-local"
                    className="border p-2 rounded"
                    value={newCheckOut}
                    onChange={(e) => setNewCheckOut(e.target.value)}
                  />

                  <br />
                  <button
                    onClick={() => saveEdit(item.id)}
                    className="bg-blue-500 text-white px-4 py-1 mt-2 rounded"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-2 flex gap-4 text-sm">
                    <p>
                      ⏰ In:{" "}
                      {item.checkIn
                        ? new Date(item.checkIn).toLocaleTimeString()
                        : "--"}
                    </p>
                    <p>
                      ⏰ Out:{" "}
                      {item.checkOut
                        ? new Date(item.checkOut).toLocaleTimeString()
                        : "--"}
                    </p>
                  </div>

                  <p className="mt-2 font-medium">
                    ⏱ {calculateHours(item.checkIn, item.checkOut)}
                  </p>
                </>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

export default Admin;