// =====================================================
// منصة إعداد الجداول المدرسية - كود JavaScript
// =====================================================

// ===== البيانات الأساسية =====
const SUBJECTS = [
    'اللغة العربية',
    'الرياضيات',
    'اللغة الفرنسية',
    'اللغة الإنجليزية',
    'علوم الطبيعة',
    'علوم فيزيائية',
    'التربية الإسلامية',
    'الاجتماعيات',
    'التربية البدنية',
    'التربية الفنية',
    'معلوماتية',
    'اللغة الأمازيغية'
];

const REQUIRED_HOURS = {
    'اللغة العربية': 23,
    'الرياضيات': 21,
    'اللغة الفرنسية': 12,
    'اللغة الإنجليزية': 16,
    'علوم الطبيعة': 12,
    'علوم فيزيائية': 12,
    'التربية الإسلامية': 4,
    'الاجتماعيات': 12,
    'التربية البدنية': 8,
    'التربية الفنية': 4,
    'معلوماتية': 4,
    'اللغة الأمازيغية': 12
};

const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

// ===== حالة التطبيق =====
let appState = {
    stage: '',
    periods: { am: 4, pm: 3 },
    classes: {},
    requiredHours: { ...REQUIRED_HOURS },
    activeSubjects: {},
    teachers: {},
    teacherArchive: {},
    guidedSessions: {},
    constraints: { teachers: {}, classes: {}, subjects: {} },
    schedule: [],
    generated: false
};

// ===== تحميل البيانات =====
function loadState() {
    const saved = localStorage.getItem('timetableState');
    if (saved) {
        appState = JSON.parse(saved);
        updateUIFromState();
    }
}

function saveState() {
    localStorage.setItem('timetableState', JSON.stringify(appState));
}

function updateUIFromState() {
    if (appState.stage) {
        document.getElementById('stageSelect').value = appState.stage;
    }
    if (appState.periods.am) {
        document.getElementById('amPeriods').value = appState.periods.am;
    }
    if (appState.periods.pm) {
        document.getElementById('pmPeriods').value = appState.periods.pm;
    }
}

// ===== التنقل بين المراحل =====
function goToStep(stepNum, options = {}) {
    // إخفاء جميع المراحل
    document.querySelectorAll('.step-section').forEach(el => {
        el.classList.remove('active');
    });

    // إظهار المرحلة المطلوبة
    const targetStep = document.getElementById(`step-${stepNum}`);
    if (targetStep) {
        targetStep.classList.add('active');
    }

    // تحديث شريط الملاحة
    document.querySelectorAll('.step-nav').forEach((el, idx) => {
        el.classList.remove('active', 'current');
        if (idx + 1 === stepNum) {
            el.classList.add('active', 'current');
        } else if (idx + 1 < stepNum) {
            el.classList.add('active');
        }
    });

    // تحديث الحالة
    appState.currentStep = stepNum;
    saveState();

    // تحديث البيانات حسب المرحلة
    if (stepNum === 2) {
        appState.stage = document.getElementById('stageSelect').value;
        appState.periods.am = parseInt(document.getElementById('amPeriods').value);
        appState.periods.pm = parseInt(document.getElementById('pmPeriods').value);
    } else if (stepNum === 3) {
        populateTeachersTable();
    }
}

function nextFromStage() {
    const stage = document.getElementById('stageSelect').value;
    if (!stage) {
        alert('الرجاء اختيار الطور التعليمي');
        return;
    }
    appState.stage = stage;
    appState.periods.am = parseInt(document.getElementById('amPeriods').value);
    appState.periods.pm = parseInt(document.getElementById('pmPeriods').value);
    saveState();
    goToStep(2);
}

// ===== المرحلة 2: توليد الأقسام =====
function generateClasses() {
    const levels = {
        1: parseInt(document.getElementById('lvl_1').value) || 0,
        2: parseInt(document.getElementById('lvl_2').value) || 0,
        3: parseInt(document.getElementById('lvl_3').value) || 0,
        4: parseInt(document.getElementById('lvl_4').value) || 0
    };

    // التحقق من أن هناك أقسام
    const totalClasses = Object.values(levels).reduce((a, b) => a + b, 0);
    if (totalClasses === 0) {
        alert('الرجاء إدخال عدد الأقسام في كل مستوى');
        return;
    }

    // توليد أسماء الأقسام
    appState.classes = {};
    appState.teachers = {};
    appState.teacherArchive = {};
    appState.guidedSessions = {};

    let classNum = 0;
    for (let level = 1; level <= 4; level++) {
        appState.classes[level] = [];
        for (let i = 1; i <= levels[level]; i++) {
            const className = `${level}م${i}`;
            appState.classes[level].push(className);
            classNum++;

            // إنشاء جلسات موجهة لكل قسم
            appState.guidedSessions[className] = generateGuidedSessions(className);
        }
    }

    // حساب ساعات المواد المطلوبة
    calculateRequiredHours(levels);

    // تهيئة المواد النشطة
    appState.activeSubjects = {};
    SUBJECTS.forEach(subject => {
        appState.activeSubjects[subject] = true;
    });

    // عرض النتائج
    displayClassesResult(levels);
    saveState();

    // إظهار الزر التالي
    document.getElementById('btnNext3').style.display = 'block';
}

function calculateRequiredHours(levels) {
    const totalClasses = Object.values(levels).reduce((a, b) => a + b, 0);
    
    // ضرب الساعات في عدد الأقسام
    appState.requiredHours = {};
    SUBJECTS.forEach(subject => {
        appState.requiredHours[subject] = REQUIRED_HOURS[subject] * totalClasses;
    });
}

function displayClassesResult(levels) {
    const resultDiv = document.getElementById('classesResult');
    let html = '<strong>📚 الأقسام المُنشأة:</strong><br>';

    for (let level = 1; level <= 4; level++) {
        if (levels[level] > 0) {
            for (let i = 1; i <= levels[level]; i++) {
                html += `<span class="badge success">${level}م${i}</span> `;
            }
        }
    }

    resultDiv.innerHTML = html;
    resultDiv.style.display = 'block';

    // عرض الملخص
    const summaryDiv = document.getElementById('schoolSummary');
    const totalClasses = Object.values(levels).reduce((a, b) => a + b, 0);
    summaryDiv.innerHTML = `
        <div class="stats" style="margin-top: 20px;">
            <div class="stat">
                <strong>${totalClasses}</strong>
                <small>إجمالي الأقسام</small>
            </div>
            <div class="stat">
                <strong>${appState.periods.am + appState.periods.pm}</strong>
                <small>إجمالي الحصص يومياً</small>
            </div>
            <div class="stat">
                <strong>${(appState.periods.am + appState.periods.pm) * 5}</strong>
                <small>الحصص الأسبوعية</small>
            </div>
            <div class="stat">
                <strong>${SUBJECTS.length}</strong>
                <small>عدد المواد</small>
            </div>
        </div>
    `;
    summaryDiv.style.display = 'block';
}

// ===== المرحلة 3: المواد والأساتذة =====
function populateTeachersTable() {
    const tbody = document.getElementById('teachersTbody');
    tbody.innerHTML = '';

    SUBJECTS.forEach(subject => {
        const row = document.createElement('tr');
        const totalClasses = Object.values(appState.classes).flat().length;
        const totalHours = appState.requiredHours[subject] || REQUIRED_HOURS[subject];

        row.innerHTML = `
            <td><strong>${subject}</strong></td>
            <td>${totalHours} ساعة</td>
            <td>
                <input type="number" 
                       id="teacher_${subject}" 
                       min="0" 
                       value="${appState.teachers[subject]?.length || 0}"
                       onchange="updateTeachersCount('${subject}', this.value)">
            </td>
            <td>
                <span class="badge ${appState.teachers[subject]?.length > 0 ? 'success' : 'gray'}">
                    ${appState.teachers[subject]?.length > 0 ? '✓ مبرمجة' : '✗ غير مبرمجة'}
                </span>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function updateTeachersCount(subject, count) {
    count = parseInt(count) || 0;

    if (count === 0) {
        appState.activeSubjects[subject] = false;
        if (appState.teachers[subject]) {
            delete appState.teachers[subject];
        }
    } else {
        appState.activeSubjects[subject] = true;
        if (!appState.teachers[subject]) {
            appState.teachers[subject] = [];
        }

        // توليد معرفات الأساتذة
        const currentCount = appState.teachers[subject].length;
        if (count > currentCount) {
            for (let i = currentCount + 1; i <= count; i++) {
                appState.teachers[subject].push({
                    id: `${subject} ${i}`,
                    subject: subject,
                    classes: [],
                    assignedHours: 0
                });
            }
        } else if (count < currentCount) {
            appState.teachers[subject] = appState.teachers[subject].slice(0, count);
        }
    }

    saveState();
    populateTeachersTable();
}

function proceedToAssignment() {
    // التحقق من أن هناك مواد مبرمجة
    const activeCount = Object.values(appState.activeSubjects).filter(v => v).length;
    if (activeCount === 0) {
        alert('الرجاء تحديد مواد واحدة على الأقل');
        return;
    }

    // نسخ بيانات الأساتذة للأرشيف
    appState.teacherArchive = JSON.parse(JSON.stringify(appState.teachers));
    saveState();
    goToStep(4);
}

// ===== المرحلة 4: الإسناد =====
function populateAssignmentPanel() {
    const container = document.getElementById('assignmentPanel');
    if (!container) return;

    container.innerHTML = '';
    const classes = Object.values(appState.classes).flat();

    for (const subject in appState.teachers) {
        if (!appState.activeSubjects[subject]) continue;

        const teachers = appState.teachers[subject];
        const card = document.createElement('div');
        card.className = 'assignment-panel';
        card.innerHTML = `<h4>${subject}</h4>`;

        teachers.forEach((teacher, idx) => {
            const teacherDiv = document.createElement('div');
            teacherDiv.style.marginBottom = '15px';
            teacherDiv.innerHTML = `
                <label><strong>${teacher.id}</strong></label>
                <div class="class-list" id="teacher-${teacher.id}">
                </div>
            `;
            card.appendChild(teacherDiv);

            const classListDiv = teacherDiv.querySelector(`#teacher-${teacher.id}`);
            classes.forEach(cls => {
                const label = document.createElement('label');
                label.className = 'class-checkbox';
                const checked = teacher.classes.includes(cls) ? 'checked' : '';
                label.innerHTML = `
                    <input type="checkbox" 
                           value="${cls}" 
                           ${checked}
                           onchange="toggleClassAssignment('${teacher.id}', '${cls}', this.checked)">
                    <span>${cls}</span>
                `;
                classListDiv.appendChild(label);
            });
        });

        container.appendChild(card);
    }
}

function toggleClassAssignment(teacherId, className, checked) {
    for (const subject in appState.teachers) {
        const teacher = appState.teachers[subject].find(t => t.id === teacherId);
        if (teacher) {
            if (checked && !teacher.classes.includes(className)) {
                teacher.classes.push(className);
            } else if (!checked && teacher.classes.includes(className)) {
                teacher.classes = teacher.classes.filter(c => c !== className);
            }
            saveState();
            return;
        }
    }
}

function proceedToConstraints() {
    // حساب عدد الساعات المسندة
    for (const subject in appState.teachers) {
        appState.teachers[subject].forEach(teacher => {
            const totalClasses = teacher.classes.length;
            const hoursPerClass = Math.ceil((appState.requiredHours[subject] || 0) / totalClasses);
            teacher.assignedHours = hoursPerClass * totalClasses;
        });
    }

    saveState();
    goToStep(5);
}

// ===== المرحلة 5: القيود =====
function populateConstraintsPanel() {
    const container = document.getElementById('constraintsPanel');
    if (!container) return;

    container.innerHTML = '';

    // قيود المواد
    const subjectConstraintsDiv = document.createElement('div');
    subjectConstraintsDiv.innerHTML = '<h4>قيود المواد:</h4>';
    subjectConstraintsDiv.innerHTML += `<small>حدد الأيام والحصص المفضلة لكل مادة</small>`;

    for (const subject of Object.keys(appState.activeSubjects).filter(s => appState.activeSubjects[s])) {
        if (!appState.constraints.subjects[subject]) {
            appState.constraints.subjects[subject] = {};
        }

        const card = document.createElement('div');
        card.style.border = '1px solid var(--border)';
        card.style.borderRadius = '8px';
        card.style.padding = '12px';
        card.style.marginTop = '12px';
        card.innerHTML = `<strong>${subject}</strong><br>`;

        const daysHtml = DAYS.map(day => {
            const periodsHtml = [];
            for (let p = 1; p <= appState.periods.am + appState.periods.pm; p++) {
                const period = p <= appState.periods.am ? `am${p}` : `pm${p - appState.periods.am}`;
                const key = `${day}|${period}`;
                const checked = appState.constraints.subjects[subject][key] ? 'checked' : '';
                periodsHtml.push(`
                    <label style="display: inline-block; margin: 5px;">
                        <input type="checkbox" 
                               value="${key}"
                               ${checked}
                               onchange="toggleSubjectConstraint('${subject}', '${key}', this.checked)">
                        ${day} - ${period}
                    </label>
                `);
            }
            return `<div>${periodsHtml.join('')}</div>`;
        }).join('');

        card.innerHTML += daysHtml;
        subjectConstraintsDiv.appendChild(card);
    }

    container.appendChild(subjectConstraintsDiv);
}

function toggleSubjectConstraint(subject, key, checked) {
    if (!appState.constraints.subjects[subject]) {
        appState.constraints.subjects[subject] = {};
    }
    if (checked) {
        appState.constraints.subjects[subject][key] = true;
    } else {
        delete appState.constraints.subjects[subject][key];
    }
    saveState();
}

// ===== المرحلة 6: الفحص والتوليد =====
function performValidation() {
    const issues = [];

    // فحص المواد
    for (const subject in appState.teachers) {
        if (!appState.activeSubjects[subject]) continue;
        if (appState.teachers[subject].length === 0) {
            issues.push(`❌ المادة "${subject}" بدون أساتذة`);
        }
    }

    // فحص الأساتذة
    for (const subject in appState.teachers) {
        appState.teachers[subject].forEach(teacher => {
            if (teacher.classes.length === 0) {
                issues.push(`⚠️ الأستاذ "${teacher.id}" بدون أقسام مسندة`);
            }
        });
    }

    // عرض النتائج
    const resultDiv = document.getElementById('validationResult');
    if (resultDiv) {
        if (issues.length === 0) {
            resultDiv.innerHTML = '<div class="success-box">✅ البيانات جاهزة للتوليد!</div>';
            document.getElementById('generateBtn').style.display = 'block';
        } else {
            resultDiv.innerHTML = '<div class="danger-box"><strong>⚠️ تنبيهات:</strong><br>' + issues.join('<br>') + '</div>';
        }
    }

    return issues.length === 0;
}

function generateSchedule() {
    if (!performValidation()) {
        alert('يوجد مشاكل في البيانات يجب حلها أولاً');
        return;
    }

    // خوارزمية توليد الجدول (مبسطة)
    appState.schedule = [];
    const classes = Object.values(appState.classes).flat();

    for (const className of classes) {
        const classSchedule = {};
        
        for (let day = 0; day < DAYS.length; day++) {
            classSchedule[DAYS[day]] = [];
            
            for (let p = 1; p <= appState.periods.am + appState.periods.pm; p++) {
                const period = p <= appState.periods.am ? `am${p}` : `pm${p - appState.periods.am}`;
                
                // البحث عن مادة لهذه الفترة
                let lesson = null;
                for (const subject in appState.teachers) {
                    if (!appState.activeSubjects[subject]) continue;
                    
                    for (const teacher of appState.teachers[subject]) {
                        if (teacher.classes.includes(className)) {
                            lesson = {
                                subject: subject,
                                teacher: teacher.id,
                                day: DAYS[day],
                                period: period
                            };
                            break;
                        }
                    }
                    if (lesson) break;
                }
                
                classSchedule[DAYS[day]][period] = lesson || { subject: 'فارغة', teacher: '' };
            }
        }
        
        appState.schedule.push({ class: className, schedule: classSchedule });
    }

    appState.generated = true;
    saveState();
    displaySchedule();
}

function displaySchedule() {
    const resultDiv = document.getElementById('scheduleResult');
    if (!resultDiv) return;

    let html = '<h3>📅 الجدول المُنشأ:</h3>';
    html += '<div class="table-wrapper"><table class="generated-table"><thead><tr><th>الفترة</th>';
    
    DAYS.forEach(day => {
        html += `<th>${day}</th>`;
    });
    html += '</tr></thead><tbody>';

    const periods = [];
    for (let p = 1; p <= appState.periods.am + appState.periods.pm; p++) {
        periods.push(p <= appState.periods.am ? `am${p}` : `pm${p - appState.periods.am}`);
    }

    if (appState.schedule.length > 0) {
        const firstClassSchedule = appState.schedule[0].schedule;
        
        periods.forEach(period => {
            html += '<tr>';
            html += `<td><strong>${period}</strong></td>`;
            
            DAYS.forEach(day => {
                const lesson = firstClassSchedule[day]?.[period];
                if (lesson && lesson.subject !== 'فارغة') {
                    html += `<td><div class="lesson"><strong>${lesson.subject}</strong><small>${lesson.teacher}</small></div></td>`;
                } else {
                    html += '<td style="background: #f0f0f0;">-</td>';
                }
            });
            
            html += '</tr>';
        });
    }

    html += '</tbody></table></div>';
    resultDiv.innerHTML = html;
}

// ===== حفظ واستيراد المشاريع =====
function exportProjectFile() {
    const dataToExport = {
        format: 'timetable-project',
        version: 1,
        exportedAt: new Date().toISOString(),
        state: appState
    };

    const json = JSON.stringify(dataToExport, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `مشروع_جدول_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function triggerProjectImport() {
    document.getElementById('projectImportInput').click();
}

function importProjectFile(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.format === 'timetable-project') {
                appState = data.state;
                saveState();
                updateUIFromState();
                alert('تم استيراد المشروع بنجاح!');
                goToStep(1);
            } else {
                alert('صيغة الملف غير صحيحة');
            }
        } catch (error) {
            alert('خطأ في قراءة الملف: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// ===== دوال مساعدة =====
function generateGuidedSessions(className) {
    return {
        'french-english': {
            id: 'french-english',
            label: 'الفرنسية / الإنجليزية',
            subjects: ['اللغة الفرنسية', 'اللغة الإنجليزية'],
            duration: 1
        },
        'math-arabic': {
            id: 'math-arabic',
            label: 'الرياضيات / اللغة العربية',
            subjects: ['الرياضيات', 'اللغة العربية'],
            duration: 1
        },
        'natural-physics': {
            id: 'natural-physics',
            label: 'علوم الطبيعة / العلوم الفيزيائية',
            subjects: ['علوم الطبيعة', 'علوم فيزيائية'],
            duration: 2
        }
    };
}

// ===== التهيئة =====
document.addEventListener('DOMContentLoaded', function() {
    loadState();
    
    // إضافة مستمعات الأحداث
    const stageSelect = document.getElementById('stageSelect');
    if (stageSelect) {
        stageSelect.addEventListener('change', function() {
            appState.stage = this.value;
            saveState();
        });
    }

    const amPeriods = document.getElementById('amPeriods');
    if (amPeriods) {
        amPeriods.addEventListener('change', function() {
            appState.periods.am = parseInt(this.value);
            saveState();
        });
    }

    const pmPeriods = document.getElementById('pmPeriods');
    if (pmPeriods) {
        pmPeriods.addEventListener('change', function() {
            appState.periods.pm = parseInt(this.value);
            saveState();
        });
    }

    // بدء البرنامج من المرحلة 1
    goToStep(1);
});

// ===== دوال إضافية للمراحل =====
function addConstraintButton() {
    populateConstraintsPanel();
    goToStep(5);
}

function proceedToGeneration() {
    goToStep(6);
    performValidation();
}