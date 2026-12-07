/* =========================================================
   VIRELLO TECHNOLOGIES
   DIGITAL ATTENDANCE PLATFORM

   FILE:
   js/form-master.js

   PURPOSE:
   FORM MASTER DASHBOARD + CLASS ATTENDANCE REGISTER

   FEATURES:
   - Firebase authentication
   - Load Form Master staff profile
   - Load organization
   - Load classes assigned to Form Master
   - Load students
   - Select class
   - Select attendance date
   - Not Recorded
   - Mark Present
   - Mark Late
   - Mark Absent
   - Save attendance
   - Load previously saved attendance
   - Prevent duplicate attendance records
   - Dashboard statistics
   - Parent attendance alerts
========================================================= */


/* =========================================================
   FIREBASE AUTH
========================================================= */

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";


/* =========================================================
   FIRESTORE
========================================================= */

import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    updateDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


/* =========================================================
   FIREBASE CONFIG
========================================================= */

import {
    auth,
    db
} from "./firebase-config.js";


/* =========================================================
   ATTENDANCE ALERT SYSTEM
========================================================= */

import {
    createAttendanceAlert
} from "./attendance-alerts.js";


/* =========================================================
   GLOBAL STATE
========================================================= */

let currentUser = null;

let currentOrganization = null;

let currentTeacher = null;

let assignedClasses = [];

let selectedClass = null;

let selectedStudents = [];

let attendanceMap = {};

let existingAttendance = {};


/* =========================================================
   DOM
========================================================= */

const loadingScreen =
    document.getElementById("loadingScreen");

const errorScreen =
    document.getElementById("errorScreen");

const errorMessage =
    document.getElementById("errorMessage");

const teacherNameElement =
    document.getElementById("teacherName");

const welcomeNameElement =
    document.getElementById("welcomeName");

const organizationNameElement =
    document.getElementById("organizationName");

const totalClassesElement =
    document.getElementById("totalClasses");

const totalStudentsElement =
    document.getElementById("totalStudents");

const presentTodayElement =
    document.getElementById("presentToday");

const lateTodayElement =
    document.getElementById("lateToday");

const classListElement =
    document.getElementById("classList");

const attendanceDateInput =
    document.getElementById("attendanceDate");

const registerClassName =
    document.getElementById("registerClassName");

const registerDescription =
    document.getElementById("registerDescription");

const attendanceRegister =
    document.getElementById("attendanceRegister");

const registerToolbar =
    document.getElementById("registerToolbar");

const toolbarInfo =
    document.getElementById("toolbarInfo");

const saveAttendanceButton =
    document.getElementById("saveAttendanceButton");

const markAllPresentButton =
    document.getElementById("markAllPresent");

const markAllAbsentButton =
    document.getElementById("markAllAbsent");

const logoutButton =
    document.getElementById("logoutButton");

/* =========================================================
   STUDENT QR SMART ATTENDANCE
========================================================= */
const startStudentScannerButton = document.getElementById("startStudentScanner");
const stopStudentScannerButton = document.getElementById("stopStudentScanner");
const printStudentQrCardsButton = document.getElementById("printStudentQrCards");
const studentQrReader = document.getElementById("studentQrReader");
const studentScannerMessage = document.getElementById("studentScannerMessage");
const studentScanResult = document.getElementById("studentScanResult");
let studentQrScanner = null;
let studentScanBusy = false;
let lastScannedToken = "";

/* =========================================================
   FORM MASTER ADD STUDENT
========================================================= */

const addStudentButton =
    document.getElementById("addStudentButton");

const studentModal =
    document.getElementById("studentModal");

const closeStudentModalButton =
    document.getElementById("closeStudentModal");

const cancelStudentModalButton =
    document.getElementById("cancelStudentModal");

const formMasterStudentForm =
    document.getElementById("formMasterStudentForm");

const studentModalClass =
    document.getElementById("studentModalClass");

const fmStudentId =
    document.getElementById("fmStudentId");

const fmStudentName =
    document.getElementById("fmStudentName");

const fmStudentDob =
    document.getElementById("fmStudentDob");

const fmStudentGender =
    document.getElementById("fmStudentGender");

const fmStudentAddress =
    document.getElementById("fmStudentAddress");

const fmParentTelephone =
    document.getElementById("fmParentTelephone");

const saveFormMasterStudent =
    document.getElementById("saveFormMasterStudent");


/* =========================================================
   OPEN ADD STUDENT
========================================================= */

function openStudentModal() {

    if (!selectedClass) {

        alert(
            "Please select your assigned class first."
        );

        return;

    }

    if (studentModalClass) {

        studentModalClass.textContent =
            `Adding student to ${selectedClass.className}.`;

    }

    if (studentModal) {

        studentModal.classList.add("show");

        studentModal.setAttribute(
            "aria-hidden",
            "false"
        );

    }

    fmStudentId?.focus();

}


/* =========================================================
   CLOSE ADD STUDENT
========================================================= */

function closeStudentModal() {

    if (studentModal) {

        studentModal.classList.remove("show");

        studentModal.setAttribute(
            "aria-hidden",
            "true"
        );

    }

    if (formMasterStudentForm) {

        formMasterStudentForm.reset();

    }

}


/* =========================================================
   ADD STUDENT MODAL EVENTS
========================================================= */

if (addStudentButton) {

    addStudentButton.addEventListener(
        "click",
        openStudentModal
    );

}

if (closeStudentModalButton) {

    closeStudentModalButton.addEventListener(
        "click",
        closeStudentModal
    );

}

if (cancelStudentModalButton) {

    cancelStudentModalButton.addEventListener(
        "click",
        closeStudentModal
    );

}

if (studentModal) {

    studentModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                studentModal
            ) {

                closeStudentModal();

            }

        }
    );

}


/* =========================================================
   FORM MASTER ADD STUDENT
========================================================= */

if (formMasterStudentForm) {

    formMasterStudentForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            if (!currentUser) {

                alert(
                    "Your session has expired. Please sign in again."
                );

                return;

            }

            if (!currentOrganization) {

                alert(
                    "Your organization could not be identified."
                );

                return;

            }

            if (!selectedClass) {

                alert(
                    "Please select your assigned class first."
                );

                closeStudentModal();

                return;

            }

            const studentId =
                String(
                    fmStudentId?.value || ""
                ).trim();

            const fullName =
                String(
                    fmStudentName?.value || ""
                ).trim();

            const dateOfBirth =
                String(
                    fmStudentDob?.value || ""
                ).trim();

            const gender =
                String(
                    fmStudentGender?.value || ""
                ).trim().toLowerCase();

            const address =
                String(
                    fmStudentAddress?.value || ""
                ).trim();

            const parentTelephone =
                String(
                    fmParentTelephone?.value || ""
                ).trim();

            if (
                !studentId ||
                !fullName ||
                !dateOfBirth ||
                !gender ||
                !address ||
                !parentTelephone
            ) {

                alert(
                    "Please complete all student registration fields."
                );

                return;

            }

            const today =
                new Date()
                    .toISOString()
                    .split("T")[0];

            if (
                dateOfBirth >
                today
            ) {

                alert(
                    "Date of birth cannot be in the future."
                );

                return;

            }

            if (saveFormMasterStudent) {

                saveFormMasterStudent.disabled =
                    true;

                saveFormMasterStudent.textContent =
                    "Adding...";

            }

            try {

                const studentsRef =
                    collection(
                        db,
                        "students"
                    );

                /*
                   Keep the same Student ID uniqueness rule
                   used by the Administrator.
                */

                const duplicateQuery =
                    query(

                        studentsRef,

                        where(
                            "organizationId",
                            "==",
                            currentOrganization.id
                        ),

                        where(
                            "studentId",
                            "==",
                            studentId
                        )

                    );

                const duplicateSnapshot =
                    await getDocs(
                        duplicateQuery
                    );

                if (
                    !duplicateSnapshot.empty
                ) {

                    throw new Error(
                        "This Student ID already exists in this organization."
                    );

                }

                /*
                   The Form Master can only add the student
                   to the class currently assigned to them.
                */

                const studentData = {

                    organizationId:
                        currentOrganization.id,

                    classId:
                        selectedClass.id,

                    className:
                        selectedClass.className,

                    studentId:
                        studentId,

                    fullName:
                        fullName,

                    dateOfBirth:
                        dateOfBirth,

                    gender:
                        gender,

                    address:
                        address,

                    parentTelephone:
                        parentTelephone,

                    status:
                        "active",

                    createdAt:
                        serverTimestamp(),

                    updatedAt:
                        serverTimestamp(),

                    createdBy:
                        currentUser.uid,

                    createdByRole:
                        "form_master",

                    createdByName:
                        currentTeacher?.fullName ||
                        currentTeacher?.name ||
                        currentUser.displayName ||
                        "Form Master"

                };

                const newStudent =
                    await addDoc(
                        studentsRef,
                        studentData
                    );

                console.log(
                    "✅ Form Master added student:",
                    newStudent.id
                );

                /*
                   Refresh the selected class without
                   changing the existing attendance system.
                */

                await loadAssignedClasses();

                const refreshedClass =
                    assignedClasses.find(
                        item =>
                            item.id ===
                            selectedClass.id
                    );

                if (refreshedClass) {

                    selectedClass =
                        refreshedClass;

                }

                await loadStudents();

                renderClasses();

                await loadAttendanceForSelectedDate();

                renderAttendanceRegister();

                updateStatistics();

                closeStudentModal();

                alert(
                    `${fullName} added to ${selectedClass.className} successfully.`
                );

            }

            catch (error) {

                console.error(
                    "❌ Form Master add student error:",
                    error
                );

                alert(
                    error.message ||
                    "Unable to add student."
                );

            }

            finally {

                if (saveFormMasterStudent) {

                    saveFormMasterStudent.disabled =
                        false;

                    saveFormMasterStudent.textContent =
                        "+ Add Student";

                }

            }

        }
    );

}



/* =========================================================
   ATTENDANCE HISTORY BUTTON
========================================================= */

function addAttendanceHistoryButton() {

    const topbarRight =
        document.querySelector(".topbar-right");

    if (!topbarRight) {
        return;
    }

    if (
        document.getElementById(
            "attendanceHistoryButton"
        )
    ) {
        return;
    }

    const button =
        document.createElement("a");

    button.id =
        "attendanceHistoryButton";

    button.href =
        "form-master-history.html";

    button.textContent =
        "Attendance History";

    button.style.cssText = `
        display:inline-flex;
        align-items:center;
        justify-content:center;
        border:0;
        background:#eef2ff;
        color:#3730a3;
        padding:9px 15px;
        border-radius:8px;
        font-weight:700;
        font-size:13px;
        text-decoration:none;
        white-space:nowrap;
        margin-right:8px;
    `;

    topbarRight.insertBefore(
        button,
        logoutButton || null
    );
}


/* =========================================================
   START
========================================================= */

console.log(
    "🔥 Virello Form Master dashboard starting..."
);


document.addEventListener(
    "DOMContentLoaded",
    () => {

        addAttendanceHistoryButton();

        const today =
            getLocalDateString();

        if (attendanceDateInput) {

            attendanceDateInput.value =
                today;

        }

        startFormMasterDashboard();

    }
);


/* =========================================================
   START DASHBOARD
========================================================= */

function startFormMasterDashboard() {

    console.log(
        "🔐 Checking Form Master authentication..."
    );

    onAuthStateChanged(
        auth,
        async user => {

            try {

                if (!user) {

                    console.log(
                        "⚠️ No authenticated Form Master."
                    );

                    window.location.href =
                        "login.html";

                    return;

                }

                currentUser =
                    user;

                console.log(
                    "✅ Form Master authenticated:",
                    user.email
                );


                await loadTeacherProfile();


                if (!currentTeacher) {
                    return;
                }


                const currentRole =
                    String(
                        currentTeacher.role || ""
                    )
                        .trim()
                        .toLowerCase();


                if (
                    currentRole !== "form_master" &&
                    currentTeacher.isFormMaster !== true
                ) {

                    console.error(
                        "⛔ Account rejected from Form Master dashboard:",
                        currentTeacher
                    );


                    try {

                        await signOut(auth);

                    }

                    catch {}


                    localStorage.removeItem(
                        "virelloFormMaster"
                    );


                    window.location.href =
                        "form-master-login.html";


                    return;

                }


                await loadOrganization();


                if (!currentOrganization) {
                    return;
                }


                await loadAssignedClasses();


                await loadTodayDashboardStatistics();


                renderClasses();


                updateStatistics();


                hideLoading();


                console.log(
                    "✅ Form Master dashboard ready."
                );

            }

            catch (error) {

                console.error(
                    "❌ Form Master dashboard error:",
                    error
                );


                showError(
                    error.message ||
                    "Unable to load Form Master dashboard."
                );

            }

        }
    );

}


/* =========================================================
   LOAD TEACHER PROFILE
========================================================= */

async function loadTeacherProfile() {

    console.log(
        "👨‍🏫 Loading Form Master profile..."
    );


    const staffRef =
        collection(
            db,
            "staff"
        );


    let teacherSnapshot =
        await getDocs(
            query(
                staffRef,
                where(
                    "userUid",
                    "==",
                    currentUser.uid
                )
            )
        );


    if (teacherSnapshot.empty) {

        teacherSnapshot =
            await getDocs(
                query(
                    staffRef,
                    where(
                        "uid",
                        "==",
                        currentUser.uid
                    )
                )
            );

    }


    if (
        teacherSnapshot.empty &&
        currentUser.email
    ) {

        teacherSnapshot =
            await getDocs(
                query(
                    staffRef,
                    where(
                        "email",
                        "==",
                        currentUser.email
                    )
                )
            );

    }


    if (teacherSnapshot.empty) {

        showError(
            "Your Form Master staff profile could not be found. Please make sure your staff account is connected to your Virello login."
        );

        return;

    }


    const teacherDocument =
        teacherSnapshot.docs[0];


    currentTeacher = {

        id:
            teacherDocument.id,

        ...teacherDocument.data()

    };


    const name =
        getTeacherName(
            currentTeacher
        );


    if (teacherNameElement) {

        teacherNameElement.textContent =
            name;

    }


    if (welcomeNameElement) {

        welcomeNameElement.textContent =
            `Welcome, ${name}`;

    }


    console.log(
        "✅ Form Master profile loaded:",
        currentTeacher
    );

}


/* =========================================================
   LOAD ORGANIZATION
========================================================= */

async function loadOrganization() {

    console.log(
        "🏢 Loading organization..."
    );


    let organizationId =
        currentTeacher.organizationId ||
        null;


    const organizationsRef =
        collection(
            db,
            "organizations"
        );


    if (organizationId) {

        const organizationQuery =
            query(
                organizationsRef,
                where(
                    "__name__",
                    "==",
                    organizationId
                )
            );


        const organizationSnapshot =
            await getDocs(
                organizationQuery
            );


        if (
            !organizationSnapshot.empty
        ) {

            const organizationDocument =
                organizationSnapshot.docs[0];


            currentOrganization = {

                id:
                    organizationDocument.id,

                ...organizationDocument.data()

            };

        }

    }


    if (!currentOrganization) {

        if (currentTeacher.ownerUid) {

            const organizationQuery =
                query(
                    organizationsRef,
                    where(
                        "ownerUid",
                        "==",
                        currentTeacher.ownerUid
                    )
                );


            const organizationSnapshot =
                await getDocs(
                    organizationQuery
                );


            if (
                !organizationSnapshot.empty
            ) {

                const organizationDocument =
                    organizationSnapshot.docs[0];


                currentOrganization = {

                    id:
                        organizationDocument.id,

                    ...organizationDocument.data()

                };

            }

        }

    }


    if (!currentOrganization) {

        showError(
            "No organization could be found for this Form Master."
        );

        return;

    }


    if (organizationNameElement) {

        organizationNameElement.textContent =
            currentOrganization.organizationName ||
            currentOrganization.name ||
            "Organization";

    }


    console.log(
        "✅ Organization loaded:",
        currentOrganization.id
    );

}


/* =========================================================
   LOAD ASSIGNED CLASSES
========================================================= */

async function loadAssignedClasses() {

    console.log(
        "📚 Loading assigned classes..."
    );


    const classesRef =
        collection(
            db,
            "classes"
        );


    const classQuery =
        query(
            classesRef,

            where(
                "organizationId",
                "==",
                currentOrganization.id
            ),

            where(
                "formMasterId",
                "==",
                currentTeacher.id
            )

        );


    const snapshot =
        await getDocs(
            classQuery
        );


    assignedClasses = [];


    snapshot.forEach(
        classDocument => {

            assignedClasses.push({

                id:
                    classDocument.id,

                ...classDocument.data(),

                studentCount:
                    0

            });

        }
    );


    for (
        const classItem
        of assignedClasses
    ) {

        const studentsRef =
            collection(
                db,
                "students"
            );


        const studentsQuery =
            query(

                studentsRef,

                where(
                    "organizationId",
                    "==",
                    currentOrganization.id
                ),

                where(
                    "classId",
                    "==",
                    classItem.id
                )

            );


        const studentsSnapshot =
            await getDocs(
                studentsQuery
            );


        classItem.studentCount =
            studentsSnapshot.size;

    }


    assignedClasses.sort(
        (a, b) =>
            getGradeNumber(
                a.className
            ) -
            getGradeNumber(
                b.className
            )
    );


    console.log(
        "✅ Assigned classes:",
        assignedClasses
    );

}


/* =========================================================
   RENDER CLASSES
========================================================= */

function renderClasses() {

    if (!classListElement) {
        return;
    }


    classListElement.innerHTML =
        "";


    if (!assignedClasses.length) {

        classListElement.innerHTML = `

            <div class="no-classes">

                No classes are currently assigned
                to you as Form Master.

            </div>

        `;

        return;

    }


    assignedClasses.forEach(
        classItem => {

            const button =
                document.createElement(
                    "button"
                );


            button.type =
                "button";


            button.className =
                "class-item";


            if (
                selectedClass &&
                selectedClass.id ===
                classItem.id
            ) {

                button.classList.add(
                    "active"
                );

            }


            button.dataset.classId =
                classItem.id;


            button.innerHTML = `

                <div class="class-item-name">

                    ${escapeHtml(
                        classItem.className ||
                        "Class"
                    )}

                </div>

                <span class="class-item-count">

                    ${classItem.studentCount}
                    Student${
                        classItem.studentCount === 1
                            ? ""
                            : "s"
                    }

                </span>

            `;


            classListElement.appendChild(
                button
            );

        }
    );

}


/* =========================================================
   CLASS CLICK
========================================================= */

if (classListElement) {

    classListElement.addEventListener(
        "click",
        async event => {

            const button =
                event.target.closest(
                    "[data-class-id]"
                );


            if (!button) {
                return;
            }


            const classId =
                button.dataset.classId;


            const classItem =
                assignedClasses.find(
                    item =>
                        item.id ===
                        classId
                );


            if (!classItem) {
                return;
            }


            await selectClass(
                classItem
            );

        }
    );

}


/* =========================================================
   SELECT CLASS
========================================================= */

async function selectClass(
    classItem
) {

    // Stop an active camera session before switching class context.
    await stopStudentQrScanner();

    console.log(
        "📚 Selecting class:",
        classItem.className
    );


    selectedClass =
        classItem;


    renderClasses();


    if (registerClassName) {

        registerClassName.textContent =
            classItem.className;

    }


    if (registerDescription) {

        registerDescription.textContent =
            `Attendance register for ${classItem.className}.`;

    }


    if (registerToolbar) {

        registerToolbar.style.display =
            "flex";

    }


    if (saveAttendanceButton) {

        saveAttendanceButton.disabled =
            false;

    }


    await loadStudents();


    await loadAttendanceForSelectedDate();


    renderAttendanceRegister();


    updateStatistics();

}


/* =========================================================
   LOAD STUDENTS
========================================================= */

async function loadStudents() {

    if (!selectedClass) {

        selectedStudents = [];

        return;

    }


    console.log(
        "👨‍🎓 Loading students:",
        selectedClass.className
    );


    const studentsRef =
        collection(
            db,
            "students"
        );


    const studentsQuery =
        query(

            studentsRef,

            where(
                "organizationId",
                "==",
                currentOrganization.id
            ),

            where(
                "classId",
                "==",
                selectedClass.id
            )

        );


    const snapshot =
        await getDocs(
            studentsQuery
        );


    selectedStudents = [];


    snapshot.forEach(
        studentDocument => {

            const student =
                studentDocument.data();


            const status =
                String(
                    student.status ||
                    "active"
                ).toLowerCase();


            if (
                status ===
                "inactive"
            ) {

                return;

            }


            selectedStudents.push({

                id:
                    studentDocument.id,

                ...student

            });

        }
    );


    selectedStudents.sort(
        (a, b) =>
            String(
                a.fullName ||
                ""
            ).localeCompare(
                String(
                    b.fullName ||
                    ""
                )
            )
    );


    console.log(
        "👨‍🎓 Students loaded:",
        selectedStudents.length
    );

    if (startStudentScannerButton) startStudentScannerButton.disabled = selectedStudents.length === 0;
    if (printStudentQrCardsButton) printStudentQrCardsButton.disabled = selectedStudents.length === 0;

}


/* =========================================================
   LOAD ATTENDANCE
========================================================= */

async function loadAttendanceForSelectedDate() {

    if (
        !selectedClass ||
        !attendanceDateInput
    ) {

        return;

    }


    const date =
        attendanceDateInput.value;


    if (!date) {
        return;
    }


    console.log(
        "📅 Loading attendance:",
        date
    );


    attendanceMap = {};

    existingAttendance = {};


    const attendanceRef =
        collection(
            db,
            "attendance"
        );


    const attendanceQuery =
        query(

            attendanceRef,

            where(
                "organizationId",
                "==",
                currentOrganization.id
            ),

            where(
                "classId",
                "==",
                selectedClass.id
            ),

            where(
                "date",
                "==",
                date
            )

        );


    const snapshot =
        await getDocs(
            attendanceQuery
        );


    snapshot.forEach(
        attendanceDocument => {

            const record =
                attendanceDocument.data();


            const studentId =
                record.studentId;


            if (!studentId) {
                return;
            }


            existingAttendance[
                studentId
            ] = {

                id:
                    attendanceDocument.id,

                ...record

            };


            attendanceMap[
                studentId
            ] =
                normalizeStatus(
                    record.status
                );

        }
    );


    selectedStudents.forEach(
        student => {

            if (
                !attendanceMap[
                    student.id
                ]
            ) {

                attendanceMap[
                    student.id
                ] =
                    "not_recorded";

            }

        }
    );


    console.log(
        "📋 Existing attendance:",
        Object.keys(
            existingAttendance
        ).length
    );

}


/* =========================================================
   RENDER ATTENDANCE REGISTER
========================================================= */

function renderAttendanceRegister() {

    if (!attendanceRegister) {
        return;
    }


    if (!selectedClass) {

        attendanceRegister.innerHTML = `

            <div class="empty-register">

                Select a class to view its students.

            </div>

        `;

        return;

    }


    if (!selectedStudents.length) {

        attendanceRegister.innerHTML = `

            <div class="empty-register">

                No students have been added to
                ${escapeHtml(
                    selectedClass.className
                )}
                yet.

            </div>

        `;

        return;

    }


    attendanceRegister.innerHTML = `

        <table class="attendance-table">

            <thead>

                <tr>

                    <th>
                        #
                    </th>

                    <th>
                        Student
                    </th>

                    <th>
                        Student ID
                    </th>

                    <th>
                        Attendance Status
                    </th>

                </tr>

            </thead>

            <tbody id="attendanceTableBody">

            </tbody>

        </table>

    `;


    const tableBody =
        document.getElementById(
            "attendanceTableBody"
        );


    selectedStudents.forEach(
        (student, index) => {

            const status =
                attendanceMap[
                    student.id
                ] ||
                "not_recorded";


            const row =
                document.createElement(
                    "tr"
                );


            row.innerHTML = `

                <td class="student-number">

                    ${index + 1}

                </td>


                <td>

                    <div class="student-name">

                        ${escapeHtml(
                            student.fullName ||
                            "Unnamed Student"
                        )}

                    </div>

                </td>


                <td>

                    <div class="student-id">

                        ${escapeHtml(
                            student.studentId ||
                            ""
                        )}

                    </div>

                </td>


                <td>

                    <div
                        class="status-buttons"
                        data-student-id="${escapeHtml(
                            student.id
                        )}"
                    >

                        <button
                            type="button"
                            class="status-button not-recorded ${
                                status === "not_recorded"
                                    ? "active"
                                    : ""
                            }"
                            data-status="not_recorded"
                        >
                            Not Recorded
                        </button>


                        <button
                            type="button"
                            class="status-button present ${
                                status === "present"
                                    ? "active"
                                    : ""
                            }"
                            data-status="present"
                        >
                            Present
                        </button>


                        <button
                            type="button"
                            class="status-button late ${
                                status === "late"
                                    ? "active"
                                    : ""
                            }"
                            data-status="late"
                        >
                            Late
                        </button>


                        <button
                            type="button"
                            class="status-button absent ${
                                status === "absent"
                                    ? "active"
                                    : ""
                            }"
                            data-status="absent"
                        >
                            Absent
                        </button>

                    </div>

                </td>

            `;


            tableBody.appendChild(
                row
            );

        }
    );


    updateToolbarInfo();

}


/* =========================================================
   STATUS BUTTON CLICK
========================================================= */

if (attendanceRegister) {

    attendanceRegister.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    "[data-status]"
                );


            if (!button) {
                return;
            }


            const container =
                button.closest(
                    "[data-student-id]"
                );


            if (!container) {
                return;
            }


            const studentId =
                container.dataset.studentId;


            const status =
                button.dataset.status;


            attendanceMap[
                studentId
            ] =
                normalizeStatus(
                    status
                );


            const buttons =
                container.querySelectorAll(
                    "[data-status]"
                );


            buttons.forEach(
                item => {

                    item.classList.remove(
                        "active"
                    );

                }
            );


            button.classList.add(
                "active"
            );


            updateToolbarInfo();

            updateStatistics();

        }
    );

}


/* =========================================================
   DATE CHANGE
========================================================= */

if (attendanceDateInput) {

    attendanceDateInput.addEventListener(
        "change",
        async () => {

            if (!selectedClass) {
                return;
            }


            try {

                attendanceDateInput.disabled =
                    true;


                await loadAttendanceForSelectedDate();


                renderAttendanceRegister();


                updateStatistics();

            }

            catch (error) {

                console.error(
                    "❌ Date attendance load error:",
                    error
                );


                showError(
                    error.message ||
                    "Unable to load attendance for this date."
                );

            }

            finally {

                attendanceDateInput.disabled =
                    false;

            }

        }
    );

}


/* =========================================================
   MARK ALL PRESENT
========================================================= */

if (markAllPresentButton) {

    markAllPresentButton.addEventListener(
        "click",
        () => {

            selectedStudents.forEach(
                student => {

                    attendanceMap[
                        student.id
                    ] =
                        "present";

                }
            );


            renderAttendanceRegister();


            updateStatistics();

        }
    );

}


/* =========================================================
   MARK ALL ABSENT
========================================================= */

if (markAllAbsentButton) {

    markAllAbsentButton.addEventListener(
        "click",
        () => {

            selectedStudents.forEach(
                student => {

                    attendanceMap[
                        student.id
                    ] =
                        "absent";

                }
            );


            renderAttendanceRegister();


            updateStatistics();

        }
    );

}


/* =========================================================
   SAVE ATTENDANCE
========================================================= */

if (saveAttendanceButton) {

    saveAttendanceButton.addEventListener(
        "click",
        async () => {

            if (!selectedClass) {

                alert(
                    "Please select a class first."
                );

                return;

            }


            const date =
                attendanceDateInput?.value;


            if (!date) {

                alert(
                    "Please select an attendance date."
                );

                return;

            }


            if (!selectedStudents.length) {

                alert(
                    "There are no students in this class."
                );

                return;

            }


            const recordedStudents =
                selectedStudents.filter(
                    student => {

                        const status =
                            normalizeStatus(
                                attendanceMap[
                                    student.id
                                ]
                            );

                        return (
                            status !==
                            "not_recorded"
                        );

                    }
                );


            if (!recordedStudents.length) {

                alert(
                    "No attendance has been recorded yet. Please mark students as Present, Late, or Absent before saving."
                );

                return;

            }


            saveAttendanceButton.disabled =
                true;


            saveAttendanceButton.textContent =
                "Saving Attendance...";

            window.virelloAttendanceSaveInProgress = true;

            try {

                let saved =
                    0;

                let skipped =
                    0;

                let alertsCreated =
                    0;

                let alertsSkipped =
                    0;


                /*
                   SAVE EACH STUDENT
                */

                for (
                    const student
                    of selectedStudents
                ) {

                    const status =
                        normalizeStatus(
                            attendanceMap[
                                student.id
                            ]
                        );


                    /*
                       DO NOT SAVE
                       NOT RECORDED
                    */

                    if (
                        status ===
                        "not_recorded"
                    ) {

                        skipped++;

                        continue;

                    }


                    const existing =
                        existingAttendance[
                            student.id
                        ];


                    const previousStatus =
                        existing
                            ? normalizeStatus(
                                existing.status
                            )
                            : null;


                    const attendanceData = {

                        organizationId:
                            currentOrganization.id,

                        classId:
                            selectedClass.id,

                        className:
                            selectedClass.className,

                        studentId:
                            student.id,

                        studentDocumentId:
                            student.id,

                        studentName:
                            student.fullName ||
                            "Student",

                        gender:
                            String(student.gender || "").trim().toLowerCase(),

                        studentNumber:
                            student.studentId ||
                            "",

                        staffId:
                            currentTeacher.id,

                        formMasterId:
                            currentTeacher.id,

                        formMasterName:
                            getTeacherName(
                                currentTeacher
                            ),

                        date:
                            date,

                        status:
                            status,

                        updatedAt:
                            serverTimestamp()

                    };


                    /*
                       PRESENT / LATE
                       CREATE CHECK-IN TIME
                    */

                    if (
                        status === "present" ||
                        status === "late"
                    ) {

                        if (
                            !existing ||
                            !existing.checkIn
                        ) {

                            attendanceData.checkIn =
                                serverTimestamp();

                        }

                    }


                    /*
                       ABSENT
                       NO CHECK-IN
                    */

                    if (
                        status === "absent"
                    ) {

                        attendanceData.checkIn =
                            null;

                        attendanceData.checkOut =
                            null;

                    }


                    let attendanceId =
                        existing?.id ||
                        "";


                    /*
                       UPDATE EXISTING
                    */

                    if (existing) {

                        await updateDoc(
                            doc(
                                db,
                                "attendance",
                                existing.id
                            ),
                            attendanceData
                        );

                    }

                    /*
                       CREATE NEW
                    */

                    else {

                        attendanceData.createdAt =
                            serverTimestamp();


                        const newAttendance =
                            await addDoc(
                                collection(
                                    db,
                                    "attendance"
                                ),
                                attendanceData
                            );


                        attendanceId =
                            newAttendance.id;

                    }


                    saved++;


                    /* =================================================
                       PARENT ATTENDANCE ALERT
                       =================================================

                       IMPORTANT:

                       Only create an alert when:

                       1. A new attendance record is created

                       OR

                       2. The attendance status has changed.

                       This prevents repeatedly creating the same
                       notification every time the Form Master presses
                       Save Attendance.
                    */

                    const statusChanged =
                        !existing ||
                        previousStatus !== status;


                    if (statusChanged) {

                        try {

                            const alertResult =
                                await createAttendanceAlert({

                                    attendanceId:
                                        attendanceId,

                                    studentId:
                                        student.id,

                                    studentName:
                                        student.fullName ||
                                        "Student",

                                    className:
                                        selectedClass.className ||
                                        "",

                                    organizationId:
                                        currentOrganization.id,

                                    date:
                                        date,

                                    status:
                                        status

                                });


                            if (
                                alertResult &&
                                alertResult.success === true
                            ) {

                                alertsCreated++;

                                console.log(
                                    "🔔 Parent attendance alert created:",
                                    alertResult
                                );

                            }

                            else {

                                alertsSkipped++;

                                console.log(
                                    "ℹ️ No parent alert created for:",
                                    student.fullName
                                );

                            }

                        }

                        catch (alertError) {

                            /*
                               Alert failure must NOT destroy
                               the attendance record.

                               Attendance has already been saved.
                            */

                            alertsSkipped++;

                            console.error(
                                "⚠️ Attendance saved, but parent alert could not be created:",
                                alertError
                            );

                        }

                    }

                }


                /*
                   RELOAD ATTENDANCE
                */

                await loadAttendanceForSelectedDate();


                renderAttendanceRegister();


                await loadTodayDashboardStatistics();


                updateStatistics();


                /*
                   SUCCESS MESSAGE
                */

                let message =
                    `Attendance saved successfully for ${saved} student${saved === 1 ? "" : "s"}.`;


                if (skipped > 0) {

                    message +=
                        ` ${skipped} student${skipped === 1 ? " was" : "s were"} left as Not Recorded.`;

                }


                if (alertsCreated > 0) {

                    message +=
                        ` ${alertsCreated} parent attendance alert${alertsCreated === 1 ? " was" : "s were"} created.`;

                }


                alert(
                    message
                );

            }

            catch (error) {

                console.error(
                    "❌ Save attendance error:",
                    error
                );


                alert(
                    error.message ||
                    "Unable to save attendance."
                );

            }

            finally {

                window.virelloAttendanceSaveInProgress = false;

                saveAttendanceButton.disabled =
                    false;

                saveAttendanceButton.textContent =
                    "Save Attendance";

            }

        }
    );

}


/* =========================================================
   TODAY DASHBOARD STATISTICS
========================================================= */

async function loadTodayDashboardStatistics() {

    if (!currentOrganization) {
        return;
    }


    const today =
        getLocalDateString();


    const total =
        assignedClasses.reduce(
            (
                value,
                classItem
            ) =>
                value +
                Number(
                    classItem.studentCount ||
                    0
                ),
            0
        );


    let present =
        0;

    let late =
        0;


    for (
        const classItem
        of assignedClasses
    ) {

        const attendanceRef =
            collection(
                db,
                "attendance"
            );


        const attendanceQuery =
            query(

                attendanceRef,

                where(
                    "organizationId",
                    "==",
                    currentOrganization.id
                ),

                where(
                    "classId",
                    "==",
                    classItem.id
                ),

                where(
                    "date",
                    "==",
                    today
                )

            );


        const snapshot =
            await getDocs(
                attendanceQuery
            );


        snapshot.forEach(
            attendanceDocument => {

                const record =
                    attendanceDocument.data();


                const status =
                    normalizeStatus(
                        record.status
                    );


                if (
                    status ===
                    "present"
                ) {

                    present++;

                }


                if (
                    status ===
                    "late"
                ) {

                    late++;

                }

            }
        );

    }


    if (totalStudentsElement) {

        totalStudentsElement.textContent =
            total;

    }


    if (presentTodayElement) {

        presentTodayElement.textContent =
            present;

    }


    if (lateTodayElement) {

        lateTodayElement.textContent =
            late;

    }


    console.log(
        "📊 Form Master statistics:",
        {
            total,
            present,
            late
        }
    );

}


/* =========================================================
   UPDATE STATISTICS
========================================================= */

function updateStatistics() {

    if (totalClassesElement) {

        totalClassesElement.textContent =
            assignedClasses.length;

    }


    const totalStudents =
        assignedClasses.reduce(
            (
                total,
                classItem
            ) =>
                total +
                Number(
                    classItem.studentCount ||
                    0
                ),
            0
        );


    if (totalStudentsElement) {

        totalStudentsElement.textContent =
            totalStudents;

    }


    let present =
        0;

    let late =
        0;


    Object.values(
        attendanceMap
    ).forEach(
        status => {

            if (
                status ===
                "present"
            ) {

                present++;

            }


            if (
                status ===
                "late"
            ) {

                late++;

            }

        }
    );


    if (presentTodayElement) {

        presentTodayElement.textContent =
            present;

    }


    if (lateTodayElement) {

        lateTodayElement.textContent =
            late;

    }

}


/* =========================================================
   TOOLBAR INFO
========================================================= */

function updateToolbarInfo() {

    if (!toolbarInfo) {
        return;
    }


    const total =
        selectedStudents.length;


    const present =
        Object.values(
            attendanceMap
        ).filter(
            status =>
                status ===
                "present"
        ).length;


    const late =
        Object.values(
            attendanceMap
        ).filter(
            status =>
                status ===
                "late"
        ).length;


    const absent =
        Object.values(
            attendanceMap
        ).filter(
            status =>
                status ===
                "absent"
        ).length;


    const notRecorded =
        Object.values(
            attendanceMap
        ).filter(
            status =>
                status ===
                "not_recorded"
        ).length;


    toolbarInfo.textContent =
        `${total} Students • ${present} Present • ${late} Late • ${absent} Absent • ${notRecorded} Not Recorded`;

}


/* =========================================================
   NORMALIZE STATUS
========================================================= */

function normalizeStatus(
    status
) {

    const value =
        String(
            status ||
            ""
        )
            .trim()
            .toLowerCase();


    if (
        value === "not_recorded" ||
        value === "not recorded" ||
        value === "pending"
    ) {

        return "not_recorded";

    }


    if (
        value ===
        "late"
    ) {

        return "late";

    }


    if (
        value ===
        "absent"
    ) {

        return "absent";

    }


    if (
        value ===
        "present"
    ) {

        return "present";

    }


    return "not_recorded";

}


/* =========================================================
   GET TEACHER NAME
========================================================= */

function getTeacherName(
    teacher
) {

    if (!teacher) {

        return "Form Master";

    }


    return (

        teacher.fullName ||

        teacher.name ||

        teacher.staffName ||

        teacher.employeeName ||

        teacher.displayName ||

        teacher.email ||

        "Form Master"

    );

}


/* =========================================================
   GET GRADE NUMBER
========================================================= */

function getGradeNumber(
    className
) {

    const match =
        String(
            className ||
            ""
        ).match(
            /(\d+)/
        );


    if (!match) {

        return 999;

    }


    return Number(
        match[1]
    );

}


/* =========================================================
   GET LOCAL DATE
========================================================= */

function getLocalDateString(
    date = new Date()
) {

    const year =
        date.getFullYear();


    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );


    return `${year}-${month}-${day}`;

}


/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeHtml(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================================
   LOGOUT
========================================================= */

if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        async () => {

            try {

                logoutButton.disabled =
                    true;


                logoutButton.textContent =
                    "Logging out...";


                await signOut(
                    auth
                );


                window.location.href =
                    "login.html";

            }

            catch (error) {

                console.error(
                    "❌ Logout error:",
                    error
                );


                logoutButton.disabled =
                    false;


                logoutButton.textContent =
                    "Logout";

            }

        }
    );

}


/* =========================================================
   STUDENT QR SMART ATTENDANCE
   Pilot implementation: scans a random QR token stored on
   the existing student document and uses the existing
   Form Master attendance save workflow.
========================================================= */

function setStudentScannerMessage(message, isError = false) {
    if (!studentScannerMessage) return;
    studentScannerMessage.textContent = message;
    studentScannerMessage.style.color = isError ? "#b91c1c" : "#475569";
}

function createStudentQrToken() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID().replaceAll("-", "");
    }
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

async function ensureStudentQrTokens() {
    if (!selectedStudents.length) throw new Error("Select a class with registered students first.");
    setStudentScannerMessage("Preparing secure QR codes for this class...");
    for (const student of selectedStudents) {
        if (!student.qrAttendanceToken) {
            const token = createStudentQrToken();
            await updateDoc(doc(db, "students", student.id), {
                qrAttendanceToken: token,
                qrAttendanceTokenCreatedAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });
            student.qrAttendanceToken = token;
        }
    }
}

async function startStudentQrScanner() {
    if (!selectedClass || !selectedStudents.length) {
        setStudentScannerMessage("Select a class before opening the scanner.", true);
        return;
    }
    if (!window.Html5Qrcode) {
        setStudentScannerMessage("The camera scanner library could not load. Check your internet connection and reload the page.", true);
        return;
    }
    try {
        await ensureStudentQrTokens();
        if (!studentQrScanner) studentQrScanner = new window.Html5Qrcode("studentQrReader");
        startStudentScannerButton.disabled = true;
        stopStudentScannerButton.disabled = false;
        setStudentScannerMessage("Camera starting. Allow camera access when your browser asks.");
        await studentQrScanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 230, height: 230 }, aspectRatio: 1.0 },
            async decodedText => await handleStudentQrScan(decodedText),
            () => {}
        );
        setStudentScannerMessage("Scanner is ready. Hold one student's QR card in front of the camera.");
    } catch (error) {
        console.error("Student QR scanner start error:", error);
        setStudentScannerMessage(error.message || "Unable to start the camera. Check browser camera permission and HTTPS hosting.", true);
        startStudentScannerButton.disabled = false;
        stopStudentScannerButton.disabled = true;
    }
}

async function stopStudentQrScanner() {
    try {
        if (studentQrScanner && studentQrScanner.isScanning) {
            await studentQrScanner.stop();
            await studentQrScanner.clear();
        }
    } catch (error) {
        console.warn("Scanner stop warning:", error);
    }
    if (startStudentScannerButton) startStudentScannerButton.disabled = selectedStudents.length === 0;
    if (stopStudentScannerButton) stopStudentScannerButton.disabled = true;
    setStudentScannerMessage("Scanner stopped.");
}

async function handleStudentQrScan(decodedText) {
    if (studentScanBusy || !selectedClass) return;
    const prefix = "VIRELLO-STUDENT:";
    if (!decodedText || !decodedText.startsWith(prefix)) {
        setStudentScannerMessage("This is not a Virello student attendance QR card.", true);
        return;
    }
    const token = decodedText.slice(prefix.length).trim();
    if (!token || token === lastScannedToken) return;
    const student = selectedStudents.find(item => item.qrAttendanceToken === token);
    if (!student) {
        setStudentScannerMessage("This student is not in the currently selected class. Select the correct class and scan again.", true);
        return;
    }
    const today = new Date();
    const localDate = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    if (attendanceDateInput && attendanceDateInput.value !== localDate) {
        setStudentScannerMessage("QR check-in is only enabled for today's attendance. Change the register date to today.", true);
        return;
    }
    const savedRecord = existingAttendance[student.id];
    const existingStatus = savedRecord ? normalizeStatus(savedRecord.status) : "not_recorded";
    if (existingStatus === "present" || existingStatus === "late") {
        lastScannedToken = token;
        setStudentScannerMessage(`${student.fullName} has already been recorded as ${existingStatus}.`, true);
        return;
    }
    studentScanBusy = true;
    lastScannedToken = token;
    try {
        attendanceMap[student.id] = "present";
        renderAttendanceRegister();
        updateToolbarInfo();
        updateStatistics();
        if (studentScanResult) {
            studentScanResult.hidden = false;
            studentScanResult.textContent = `✓ ${student.fullName} · ${selectedClass.className} · PRESENT`;
        }
        setStudentScannerMessage(`Recording attendance for ${student.fullName}...`);
        if (saveAttendanceButton) saveAttendanceButton.click();
        // Wait for the existing attendance save workflow (including parent
        // alerts) to finish before accepting another card.
        const waitForAttendanceSave = () => {
            if (window.virelloAttendanceSaveInProgress) {
                window.setTimeout(waitForAttendanceSave, 250);
                return;
            }
            studentScanBusy = false;
            lastScannedToken = "";
            setStudentScannerMessage("Ready for the next student. Hold the next QR card in front of the camera.");
        };
        window.setTimeout(waitForAttendanceSave, 250);
    } catch (error) {
        studentScanBusy = false;
        lastScannedToken = "";
        console.error("Student QR attendance error:", error);
        setStudentScannerMessage("Could not record this scan. Please use the manual register and try again.", true);
    }
}

async function printSelectedClassQrCards() {
    if (!selectedClass || !selectedStudents.length) {
        setStudentScannerMessage("Select a class with registered students first.", true);
        return;
    }
    try {
        await ensureStudentQrTokens();
        const printWindow = window.open("", "_blank");
        if (!printWindow) {
            setStudentScannerMessage("Allow pop-ups for Virello to print student ID cards.", true);
            return;
        }
        const escapeHtml = value => String(value ?? "").replace(/[&<>\"']/g, character => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        }[character]));
        const schoolName = currentOrganization?.name || currentOrganization?.organizationName || "Your School";
        const cards = selectedStudents.map(student => ({
            name: student.fullName || "Student",
            studentId: student.studentId || student.id || "",
            className: student.className || selectedClass.className || "",
            qr: `VIRELLO-STUDENT:${student.qrAttendanceToken}`
        }));
        const cardMarkup = cards.map((card, index) => `
            <article class="id-card">
                <header class="card-header">
                    <div class="brand-mark">V</div>
                    <div class="brand-copy"><strong>VIRELLO TECHNOLOGIES</strong><small>SMART SCHOOL MANAGEMENT</small></div>
                    <div class="school-name">${escapeHtml(schoolName)}</div>
                </header>
                <div class="gold-rule"></div>
                <div class="card-title">STUDENT ID CARD</div>
                <main class="card-content">
                    <section class="student-details">
                        <div class="field-label">STUDENT NAME</div>
                        <div class="student-name">${escapeHtml(card.name)}</div>
                        <div class="detail-row"><span>CLASS</span><strong>${escapeHtml(card.className)}</strong></div>
                        <div class="detail-row"><span>STUDENT ID</span><strong>${escapeHtml(card.studentId)}</strong></div>
                        <div class="motto">LEARN&nbsp; • &nbsp;GROW&nbsp; • &nbsp;EXCEL</div>
                    </section>
                    <section class="qr-panel">
                        <div class="qr-box"><div class="qr-code" id="student-qr-${index}"></div></div>
                        <strong>SCAN FOR ATTENDANCE</strong><small>Keep this card safe</small>
                    </section>
                </main>
                <footer class="card-footer">POWERED BY VIRELLO TECHNOLOGIES</footer>
            </article>`).join("");
        const qrValues = JSON.stringify(cards.map(card => card.qr));
        printWindow.document.open();
        printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Virello Student ID Cards</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:12mm;background:#eef2f7;color:#111827;font-family:Arial,Helvetica,sans-serif}.print-heading{max-width:180mm;margin:0 auto 8mm;color:#172554;font-size:15px;font-weight:700}.cards{display:grid;grid-template-columns:repeat(2,85.6mm);justify-content:center;gap:7mm}.id-card{width:85.6mm;height:54mm;overflow:hidden;position:relative;background:#fff;border:.35mm solid #cbd5e1;border-radius:3mm;box-shadow:0 1mm 3mm rgba(15,23,42,.12);break-inside:avoid;page-break-inside:avoid}.card-header{height:12mm;padding:1.8mm 2.5mm;display:flex;align-items:center;gap:1.8mm;color:white;background:#08275c}.brand-mark{width:7mm;height:7mm;flex:none;display:grid;place-items:center;border:.45mm solid #fbbf24;border-radius:50%;color:#fbbf24;font-size:15pt;font-weight:900}.brand-copy{min-width:0}.brand-copy strong{display:block;font-size:7.2pt;letter-spacing:.25px;white-space:nowrap}.brand-copy small{display:block;margin-top:.7mm;color:#dbeafe;font-size:4.5pt;letter-spacing:.35px}.school-name{margin-left:auto;max-width:31mm;text-align:right;font-size:6pt;line-height:1.15;font-weight:700}.gold-rule{height:1.2mm;background:#fbbf24}.card-title{margin:1.4mm 0 .5mm;text-align:center;color:#08275c;font-size:7pt;font-weight:900;letter-spacing:1px}.card-content{display:flex;align-items:center;gap:2mm;padding:1mm 2.8mm 0;height:31mm}.student-details{flex:1;min-width:0}.field-label{color:#64748b;font-size:5pt;font-weight:800;letter-spacing:.8px}.student-name{margin:1mm 0 2mm;color:#111827;font-size:10pt;line-height:1.05;font-weight:800;overflow-wrap:anywhere}.detail-row{display:flex;flex-direction:column;gap:.4mm;margin:1.2mm 0}.detail-row span{color:#64748b;font-size:4.6pt;font-weight:800;letter-spacing:.5px}.detail-row strong{color:#172554;font-size:7pt}.motto{margin-top:2mm;color:#173b78;font-size:5pt;font-weight:900;letter-spacing:.3px}.qr-panel{width:26mm;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8mm;padding:1.2mm;border:.35mm solid #0b2c63;border-radius:2mm;color:#08275c;text-align:center}.qr-box{width:21mm;height:21mm;display:grid;place-items:center;background:#fff}.qr-code,.qr-code img,.qr-code canvas{width:21mm!important;height:21mm!important;display:block}.qr-panel strong{font-size:5pt;line-height:1.1}.qr-panel small{color:#64748b;font-size:4.2pt}.card-footer{position:absolute;bottom:0;left:0;right:0;height:5mm;display:grid;place-items:center;color:white;background:#08275c;font-size:5pt;font-weight:800;letter-spacing:.7px}@page{size:A4 portrait;margin:10mm}@media print{body{padding:0;background:white}.print-heading{display:none}.cards{gap:5mm}.id-card{box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}}@media screen and (max-width:700px){body{padding:10px}.cards{grid-template-columns:1fr;justify-items:center}}
</style></head><body><div class="print-heading">Virello Student ID Cards — ${escapeHtml(selectedClass.className)} (${cards.length} students)</div><div class="cards">${cardMarkup}</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script><script>const qrValues=${qrValues};function buildQRCodes(){if(!window.QRCode){document.body.insertAdjacentHTML("afterbegin",'<p style="color:#b91c1c;font-family:Arial">QR library did not load. Check your internet connection and try again.</p>');return;}qrValues.forEach((value,index)=>{new QRCode(document.getElementById("student-qr-"+index),{text:value,width:260,height:260,correctLevel:QRCode.CorrectLevel.H});});setTimeout(()=>window.print(),900);}window.addEventListener("load",buildQRCodes);<\/script></body></html>`);
        printWindow.document.close();
        setStudentScannerMessage(`Prepared ${cards.length} Virello ID cards for ${selectedClass.className}.`);
    } catch (error) {
        console.error("QR card generation error:", error);
        setStudentScannerMessage(error.message || "Could not generate student ID cards.", true);
    }
}

if (startStudentScannerButton) startStudentScannerButton.addEventListener("click", startStudentQrScanner);
if (stopStudentScannerButton) stopStudentScannerButton.addEventListener("click", stopStudentQrScanner);
if (printStudentQrCardsButton) printStudentQrCardsButton.addEventListener("click", printSelectedClassQrCards);

/* =========================================================
   HIDE LOADING
========================================================= */

function hideLoading() {

    if (loadingScreen) {

        loadingScreen.style.display =
            "none";

    }

}


/* =========================================================
   SHOW ERROR
========================================================= */

function showError(
    message
) {

    console.error(
        "❌ Virello Form Master Error:",
        message
    );


    if (loadingScreen) {

        loadingScreen.style.display =
            "none";

    }


    if (errorScreen) {

        errorScreen.style.display =
            "flex";

    }


    if (errorMessage) {

        errorMessage.textContent =
            message;

    }

}


/* =========================================================
   FINAL
========================================================= */

console.log(
    "✅ Virello form-master.js loaded successfully."
);
