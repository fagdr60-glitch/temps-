// ===========================
// متغيرات البيانات الرئيسية
// ===========================

let projectData = {
  stage: '',
  schoolDays: 5,
  amPeriods: 4,
  pmPeriods: 3,
  classes: [],
  subjects: [],
  teachers: [],
  assignments: {},
  constraints: {},
  timetable: null
};

const SUBJECTS_DATABASE = {
  middle: [
    { id: 'ar', name: 'اللغة العربية', hours: 5 },
    { id: 'en', name: 'اللغة الإنجليزية', hours: 3 },
    { id: 'fr', name: 'اللغة الفرنسية', hours: 2 },
    { id: 'math', name: 'الرياضيات', hours: 5 },
    { id: 'science', name: 'العلوم', hours: 4 },
    { id: 'history', name: 'التاريخ والجغرافيا', hours: 3 },
    { id: 'civic', name: 'التربية المدنية', hours: 2 },
    { id: 'sport', name: 'التربية البدنية', hours: 2 },
    { id: 'art', name: 'التربية التشكيلية', hours: 1 },
    { id: 'music', name: 'التربية الموسيقية', hours: 1 }
  ]
};

// ===========================
// التنقل بين المراحل
// ===========================

function goToStep(stepNum, options = {}) {
  const { direct = false } = options;

  if (direct && !validateStep(stepNum - 1)) {
    alert('⚠️ يجب ملء المرحلة السابقة أولاً');
    return;
  }

  // إخفاء جميع المراحل
  document.querySelectorAll('.step-section').forEach(s => s.classList.remove('active'));
  
  // إظهار المرحلة المطلوبة
  document.getElementById(`step-${stepNum}`).classList.add('active');

  // تحديث شريط الخطوات
  document.querySelectorAll('.step-nav').forEach((nav, idx) => {
    nav.classList.remove('active', 'current');
    if (idx + 1 === stepNum) {
      nav.classList.add('active', 'current');
    } else if (idx + 1 < stepNum) {
      nav.classList.add('active');
    }
  });

  // تنفيذ دوال التهيئة حسب المرحلة
  if (stepNum === 3) initializeSubjectsTable();
  if (stepNum === 4) initializeAssignmentPanel();
  if (stepNum === 5) initializeConstraintsPanel();
  if (stepNum === 6) initializeCheckPanel();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function nextFromStage() {
  if (validateStep(1)) goToStep(2);
}

function validateStep(stepNum) {
  if (stepNum === 1) {
    return projectData.stage !== '';
  }
  if (stepNum === 2) {
    return projectData.classes.length > 0;
  }
  if (stepNum === 3) {
    return projectData.subjects.length > 0;
  }
  return true;
}

// ===========================
// المرحلة 1: إعداد المؤسسة
// ===========================

document.addEventListener('DOMContentLoaded', () => {
  const stageSelect = document.getElementById('stageSelect');
  const amPeriodsSelect = document.getElementById('amPeriods');
  const pmPeriodsSelect = document.getElementById('pmPeriods');

  if (stageSelect) {
    stageSelect.addEventListener('change', (e) => {
      projectData.stage = e.target.value;
    });
  }

  if (amPeriodsSelect) {
    amPeriodsSelect.addEventListener('change', (e) => {
      projectData.amPeriods = parseInt(e.target.value);
    });
  }

  if (pmPeriodsSelect) {
    pmPeriodsSelect.addEventListener('change', (e) => {
      projectData.pmPeriods = parseInt(e.target.value);
    });
  }
});

function exportProjectFile() {
  const json = JSON.stringify(projectData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `school-schedule-${new Date().getTime()}.json`;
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
      const imported = JSON.parse(e.target.result);
      projectData = { ...projectData, ...imported };
      alert('✅ تم استيراد المشروع بنجاح');
      location.reload();
    } catch (err) {
      alert('❌ خطأ في ملف المشروع: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// ===========================
// المرحلة 2: توليد الأقسام
// ===========================

function generateClasses() {
  const levels = [
    document.getElementById('lvl_1').value,
    document.getElementById('lvl_2').value,
    document.getElementById('lvl_3').value,
    document.getElementById('lvl_4').value
  ].map(v => parseInt(v));

  if (levels.every(v => v === 0)) {
    alert('⚠️ أدخل عدد الأقسام');
    return;
  }

  projectData.classes = [];
  const levelNames = ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة'];

  levels.forEach((count, lvl) => {
    for (let i = 1; i <= count; i++) {
      projectData.classes.push({
        id: `${lvl + 1}-${i}`,
        name: `${levelNames[lvl]} - قسم ${i}`,
        level: lvl + 1,
        number: i
      });
    }
  });

  displayClassesResult();
  document.getElementById('btnNext3').style.display = 'inline-block';
}

function displayClassesResult() {
  const container = document.getElementById('classesResult');
  container.innerHTML = projectData.classes
    .map(c => `<span class="badge">${c.name}</span>`)
    .join('');
  container.style.display = 'flex';

  const summary = document.getElementById('schoolSummary');
  const totalHours = projectData.classes.length * (projectData.amPeriods + projectData.pmPeriods) * projectData.schoolDays;
  summary.innerHTML = `
    <div class="info-box">
      <strong>📊 ملخص المؤسسة:</strong>
      <ul>
        <li>عدد الأقسام: <strong>${projectData.classes.length}</strong></li>
        <li>الحصص يومياً: <strong>${projectData.amPeriods + projectData.pmPeriods}</strong></li>
        <li>عدد أيام الدراسة: <strong>${projectData.schoolDays}</strong></li>
        <li>إجمالي الساعات أسبوعياً: <strong>${totalHours}</strong></li>
      </ul>
    </div>
  `;
  summary.style.display = 'block';
}

// ===========================
// المرحلة 3: المواد والأساتذة
// ===========================

function initializeSubjectsTable() {
  const stage = projectData.stage || 'middle';
  const subjects = SUBJECTS_DATABASE[stage] || [];
  const tbody = document.getElementById('teachersTbody');

  if (!tbody) return;

  tbody.innerHTML = subjects
    .map(subject => `
      <tr>
        <td><strong>${subject.name}</strong></td>
        <td>${subject.hours} ساعات</td>
        <td>
          <input 
            type="number" 
            min="0" 
            value="0" 
            data-subject="${subject.id}"
            class="subject-teachers-input"
            style="width:80px; padding:8px; border:1px solid var(--border); border-radius:6px;"
          >
        </td>
        <td><span class="badge" style="display:none"></span></td>
      </tr>
    `)
    .join('');
}

function activateSubjects() {
  const inputs = document.querySelectorAll('.subject-teachers-input');
  const stage = projectData.stage || 'middle';
  const subjectsDb = SUBJECTS_DATABASE[stage] || [];

  projectData.subjects = [];
  projectData.teachers = [];

  let teacherId = 1;

  inputs.forEach(input => {
    const subjectId = input.dataset.subject;
    const teacherCount = parseInt(input.value) || 0;

    if (teacherCount > 0) {
      const subject = subjectsDb.find(s => s.id === subjectId);
      projectData.subjects.push({
        id: subjectId,
        name: subject.name,
        hours: subject.hours,
        teacherCount: teacherCount
      });

      for (let i = 0; i < teacherCount; i++) {
        projectData.teachers.push({
          id: `teacher-${teacherId}`,
          name: `${subject.name} ${i + 1}`,
          subject: subjectId,
          hoursPerWeek: Math.ceil(subject.hours * projectData.classes.length / teacherCount)
        });
        teacherId++;
      }
    }
  });

  if (projectData.subjects.length === 0) {
    alert('⚠️ اختر مادة واحدة على الأقل');
    return;
  }

  displayTeachersResult();
  document.getElementById('btnNext4').style.display = 'inline-block';
}

function displayTeachersResult() {
  const container = document.getElementById('teachersResult');
  container.innerHTML = `
    <strong>✅ المواد المفعلة: ${projectData.subjects.length}</strong><br>
    <strong>👨‍🏫 عدد الأساتذة: ${projectData.teachers.length}</strong>
  `;
  container.style.display = 'block';
}

// ===========================
// المرحلة 4: الإسناد
// ===========================

function initializeAssignmentPanel() {
  const container = document.getElementById('assignmentPanel');
  if (!container) return;

  const teachersList = projectData.teachers.map(t => `
    <div class="assignment-panel">
      <h4>${t.name}</h4>
      <div class="class-list" id="classes-for-${t.id}">
        ${projectData.classes.map(c => `
          <label class="class-checkbox">
            <input type="checkbox" name="${t.id}" value="${c.id}" ${isAssigned(t.id, c.id) ? 'checked' : ''}>
            ${c.name}
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');

  container.innerHTML = teachersList;
}

function isAssigned(teacherId, classId) {
  return (projectData.assignments[teacherId] || []).includes(classId);
}

function confirmAssignments() {
  projectData.assignments = {};
  projectData.teachers.forEach(teacher => {
    const checkboxes = document.querySelectorAll(`input[name="${teacher.id}"]:checked`);
    projectData.assignments[teacher.id] = Array.from(checkboxes).map(cb => cb.value);
  });

  if (Object.values(projectData.assignments).every(v => v.length === 0)) {
    alert('⚠️ أسند كل أستاذ إلى قسم واحد على الأقل');
    return;
  }

  alert('✅ تم تحديث الإسناد');
  document.getElementById('btnNext5').style.display = 'inline-block';
}

// ===========================
// المرحلة 5: القيود
// ===========================

function initializeConstraintsPanel() {
  const container = document.getElementById('constraintsPanel');
  if (!container) return;

  const daysOfWeek = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const periodCount = projectData.amPeriods + projectData.pmPeriods;

  let html = '<h3>حظر الفترات الزمنية</h3>';

  projectData.teachers.forEach(teacher => {
    html += `<div class="assignment-panel"><h4>${teacher.name}</h4>`;
    html += '<table class="timetable-grid"><thead><tr><th>اليوم</th>';
    
    for (let i = 1; i <= periodCount; i++) {
      html += `<th>الحصة ${i}</th>`;
    }
    
    html += '</tr></thead><tbody>';

    daysOfWeek.forEach((day, dayIdx) => {
      html += `<tr><td>${day}</td>`;
      for (let period = 1; period <= periodCount; period++) {
        const key = `${teacher.id}-${dayIdx}-${period}`;
        const isBlocked = projectData.constraints[key] || false;
        html += `<td class="${isBlocked ? 'blocked' : ''}" onclick="toggleConstraint('${key}')" style="cursor:pointer; padding:8px;">
          ${isBlocked ? '❌' : '✓'}
        </td>`;
      }
      html += '</tr>';
    });

    html += '</tbody></table></div>';
  });

  container.innerHTML = html;
}

function toggleConstraint(key) {
  projectData.constraints[key] = !projectData.constraints[key];
  initializeConstraintsPanel(); // إعادة رسم الجدول
}

// ===========================
// المرحلة 6: الفحص والتوليد
// ===========================

function initializeCheckPanel() {
  const container = document.getElementById('checkPanel');
  if (!container) return;

  const checks = [
    { ok: projectData.stage, msg: '✅ اختيار الطور التعليمي' },
    { ok: projectData.classes.length > 0, msg: '✅ توليد الأقسام' },
    { ok: projectData.subjects.length > 0, msg: '✅ تفعيل المواد' },
    { ok: Object.keys(projectData.assignments).length > 0, msg: '✅ إسناد الأساتذة' }
  ];

  let html = '<ul class="check-list">';
  checks.forEach(check => {
    const className = check.ok ? 'ok' : 'error';
    html += `<li class="${className}">${check.msg}</li>`;
  });
  html += '</ul>';

  container.innerHTML = html;

  document.getElementById('btnGenerate').style.display = 'inline-block';
}

// ===========================
// توليد الجدول
// ===========================

function generateTimetable() {
  if (!validateAllData()) {
    alert('⚠️ بيانات غير كاملة');
    return;
  }

  projectData.timetable = createTimetableStructure();
  displayGeneratedTimetable();
  alert('✅ تم توليد الجدول بنجاح');
}

function validateAllData() {
  return projectData.stage && 
         projectData.classes.length > 0 && 
         projectData.subjects.length > 0 && 
         Object.keys(projectData.assignments).length > 0;
}

function createTimetableStructure() {
  const timetable = {};
  const daysCount = projectData.schoolDays;
  const periodsCount = projectData.amPeriods + projectData.pmPeriods;

  projectData.classes.forEach(classroom => {
    timetable[classroom.id] = {};
    for (let day = 0; day < daysCount; day++) {
      timetable[classroom.id][day] = new Array(periodsCount).fill(null);
    }
  });

  return timetable;
}

function displayGeneratedTimetable() {
  const container = document.getElementById('resultTable');
  if (!container) return;

  const daysOfWeek = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const periodCount = projectData.amPeriods + projectData.pmPeriods;

  let html = '<div class="table-wrapper">';

  projectData.classes.forEach(classroom => {
    html += `<h3>${classroom.name}</h3><table class="generated-table"><thead><tr><th>اليوم</th>`;
    
    for (let i = 1; i <= periodCount; i++) {
      html += `<th>الحصة ${i}</th>`;
    }
    
    html += '</tr></thead><tbody>';

    for (let day = 0; day < projectData.schoolDays; day++) {
      html += `<tr><td><strong>${daysOfWeek[day]}</strong></td>`;
      
      for (let period = 0; period < periodCount; period++) {
        const lesson = projectData.timetable[classroom.id][day][period];
        const content = lesson ? `<div class="lesson"><strong>${lesson.subject}</strong><small>${lesson.teacher}</small></div>` : '';
        html += `<td>${content}</td>`;
      }
      
      html += '</tr>';
    }

    html += '</tbody></table>';
  });

  html += '</div>';
  container.innerHTML = html;
  container.style.display = 'block';
}

// ===========================
// وظائف مساعدة
// ===========================

function downloadTimetable() {
  const json = JSON.stringify(projectData.timetable, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `timetable-${new Date().getTime()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

console.log('✅ تم تحميل نظام إدارة الجداول المدرسية بنجاح');
