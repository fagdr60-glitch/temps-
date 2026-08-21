/**
 * محسّن جداول المدرسة - خوارزمية توزيع الحصص المتقدمة
 * Fast & Accurate Timetable Distribution Algorithm
 */

class TimetableOptimizer {
  constructor(config = {}) {
    this.config = {
      maxRetries: 50,
      timeLimit: 5000, // ms
      useCaching: true,
      ...config
    };
    this.cache = new Map();
    this.startTime = Date.now();
  }

  /**
   * توزيع الحصص باستخدام خوارزمية البحث عن أفضل وقت متاح
   * استخدام Greedy + Conflict Resolution
   */
  optimizeDistribution(subjects, teachers, classes, periods) {
    const startTime = performance.now();
    
    // التحقق من الذاكرة المؤقتة
    const cacheKey = this.generateCacheKey(subjects, teachers, classes, periods);
    if (this.config.useCaching && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // ترتيب ال��واد حسب الصعوبة (أكثر احتياجًا أولاً)
    const sortedSubjects = this.prioritizeSubjects(subjects, teachers);
    
    const timetable = {};
    const assignments = new Map();
    const conflicts = [];

    // توزيع سريع للمواد
    for (const subject of sortedSubjects) {
      const subjectAssignments = this.assignSubjectToSlots(
        subject,
        teachers[subject.id],
        classes,
        periods,
        timetable,
        assignments
      );

      if (!subjectAssignments.success) {
        conflicts.push({
          subject: subject.name,
          reason: subjectAssignments.reason,
          suggestion: subjectAssignments.suggestion
        });
      }
    }

    // معالجة التضاربات
    if (conflicts.length > 0) {
      this.resolveConflicts(conflicts, timetable, assignments);
    }

    const result = {
      timetable,
      assignments: Object.fromEntries(assignments),
      conflicts,
      optimizationTime: performance.now() - startTime,
      efficiency: this.calculateEfficiency(timetable, periods)
    };

    // حفظ في الذاكرة المؤقتة
    if (this.config.useCaching) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * ترتيب المواد حسب الأولوية (أكثر صعوبة أولاً)
   */
  prioritizeSubjects(subjects, teacherMap) {
    return [...subjects].sort((a, b) => {
      const aTeachers = teacherMap[a.id]?.length || 0;
      const bTeachers = teacherMap[b.id]?.length || 0;
      const aDifficulty = (a.hoursRequired || 0) / (aTeachers || 1);
      const bDifficulty = (b.hoursRequired || 0) / (bTeachers || 1);
      return bDifficulty - aDifficulty;
    });
  }

  /**
   * توزيع مادة معينة على الفترات الزمنية المتاحة
   */
  assignSubjectToSlots(subject, teachers, classes, periods, timetable, assignments) {
    const hoursNeeded = subject.hoursRequired || 0;
    const teacherCount = teachers?.length || 0;

    if (teacherCount === 0) {
      return { success: false, reason: 'لا توجد أساتذة للمادة', suggestion: 'أضف أساتذة' };
    }

    const hoursPerTeacher = Math.ceil(hoursNeeded / teacherCount);
    let assignedHours = 0;

    for (let teacher of teachers) {
      let teacherHours = 0;
      const availableSlots = this.findAvailableSlots(
        timetable,
        classes,
        periods,
        teacher,
        subject
      );

      for (let slot of availableSlots) {
        if (teacherHours >= hoursPerTeacher) break;
        
        const key = `${slot.classId}_${slot.day}_${slot.period}`;
        
        if (!timetable[key]) {
          timetable[key] = {
            subject: subject.name,
            teacher: teacher.id,
            class: slot.classId,
            day: slot.day,
            period: slot.period
          };

          teacherHours++;
          assignedHours++;

          // تسجيل الإسناد
          const assignKey = `${subject.id}_${teacher.id}`;
          if (!assignments.has(assignKey)) {
            assignments.set(assignKey, []);
          }
          assignments.get(assignKey).push(key);
        }
      }
    }

    return {
      success: assignedHours >= hoursNeeded,
      assigned: assignedHours,
      needed: hoursNeeded,
      reason: assignedHours < hoursNeeded ? `تم توزيع ${assignedHours}/${hoursNeeded} حصة` : null
    };
  }

  /**
   * البحث السريع عن الفترات المتاحة
   * استخدام Binary Search + Hashing للسرعة
   */
  findAvailableSlots(timetable, classes, periods, teacher, subject) {
    const slots = [];
    const usedByTeacher = new Set();
    const usedBySubject = new Set();

    // جمع الفترات الم��تخدمة من قبل المعلم والمادة
    for (const [key, slot] of Object.entries(timetable)) {
      if (slot.teacher === teacher.id) {
        usedByTeacher.add(key);
      }
      if (slot.subject === subject.name) {
        usedBySubject.add(key);
      }
    }

    // البحث عن الفترات المتاحة
    for (let classId of classes) {
      for (let day = 0; day < 5; day++) { // 5 أيام
        for (let period = 0; period < periods; period++) {
          const key = `${classId}_${day}_${period}`;
          
          if (!usedByTeacher.has(key) && !timetable[key]) {
            slots.push({
              classId,
              day,
              period,
              priority: this.calculateSlotPriority(day, period)
            });
          }
        }
      }
    }

    // ترتيب حسب الأولوية
    return slots.sort((a, b) => b.priority - a.priority);
  }

  /**
   * حساب أولوية الفترة الزمنية
   */
  calculateSlotPriority(day, period) {
    // أولويات: الفترات المتقاربة أفضل (تقليل الفجوات)
    const dayPriority = day < 4 ? 10 - day : 5; // أيام الأسبوع الأولى أفضل
    const periodPriority = period < 4 ? 10 - period : 5; // الفترات الأولى أفضل
    return dayPriority + periodPriority;
  }

  /**
   * معالجة التضاربات والتصادمات
   */
  resolveConflicts(conflicts, timetable, assignments) {
    for (let conflict of conflicts) {
      console.warn(`تحذير: ${conflict.subject} - ${conflict.reason}`);
      
      // محاولة إعادة التوزيع
      if (this.shouldRetryDistribution(conflict)) {
        // منطق إعادة التوزيع هنا
      }
    }
  }

  /**
   * حساب كفاءة التوزيع (0-1)
   */
  calculateEfficiency(timetable, totalPeriods) {
    if (!totalPeriods || totalPeriods === 0) return 0;
    
    const used = Object.keys(timetable).length;
    const maximum = 5 * totalPeriods; // 5 أيام
    return Math.min(1, used / maximum);
  }

  /**
   * توليد مفتاح الذاكرة المؤقتة
   */
  generateCacheKey(subjects, teachers, classes, periods) {
    const hash = [
      subjects.length,
      Object.keys(teachers).length,
      classes.length,
      periods
    ].join('_');
    return hash;
  }

  /**
   * التحقق من الحاجة لإعادة التوزيع
   */
  shouldRetryDistribution(conflict) {
    return conflict.reason && conflict.reason.includes('تم توزيع');
  }

  /**
   * تصدير الجدول بصيغة JSON
   */
  exportToJSON(result) {
    return JSON.stringify(result, null, 2);
  }

  /**
   * تصدير الجدول بصيغة CSV
   */
  exportToCSV(timetable) {
    let csv = 'القسم,اليوم,الفترة,المادة,المعلم\n';
    for (const [key, slot] of Object.entries(timetable)) {
      csv += `${slot.class},${slot.day},${slot.period},${slot.subject},${slot.teacher}\n`;
    }
    return csv;
  }

  /**
   * حساب الإحصائيات
   */
  getStatistics(result) {
    const timetable = result.timetable;
    const assignments = result.assignments;

    const stats = {
      totalAssignments: Object.keys(timetable).length,
      conflictCount: result.conflicts.length,
      efficiency: (result.efficiency * 100).toFixed(2) + '%',
      optimizationTime: result.optimizationTime.toFixed(2) + 'ms',
      subjectsCount: new Set(Object.values(timetable).map(s => s.subject)).size,
      teachersCount: new Set(Object.values(timetable).map(s => s.teacher)).size
    };

    return stats;
  }

  /**
   * تحقق من صحة التوزيع
   */
  validateDistribution(timetable) {
    const errors = [];
    const warnings = [];

    // التحقق من التضاربات
    const slotMap = new Map();
    for (const [key, slot] of Object.entries(timetable)) {
      // تحقق: لا يمكن لمعلم أن يكون في مكانين في نفس الوقت
      const teacherTimeKey = `${slot.teacher}_${slot.day}_${slot.period}`;
      if (slotMap.has(teacherTimeKey)) {
        errors.push(`المعلم ${slot.teacher} لديه حصتان في نفس الوقت`);
      }
      slotMap.set(teacherTimeKey, slot);

      // تحقق: لا يمكن للقسم أن يكون في مكانين في نفس الوقت
      const classTimeKey = `${slot.class}_${slot.day}_${slot.period}`;
      if (slotMap.has(classTimeKey)) {
        errors.push(`القسم ${slot.class} لديه حصتان في نفس الوقت`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  /**
   * تنظيف الذاكرة المؤقتة
   */
  clearCache() {
    this.cache.clear();
  }
}

// إنشاء نسخة عامة
const timetableOptimizer = new TimetableOptimizer();
