/**
 * محسّن جداول المدرسة - خوارزمية توزيع حقيقية وموثوقة
 */

class ScheduleGenerator {
  constructor() {
    this.slots = new Map();
    this.teacherSchedule = new Map();
    this.classSchedule = new Map();
    this.errors = [];
    this.warnings = [];
  }

  /**
   * توليد الجدول الزمني
   */
  generate(config) {
    this.slots.clear();
    this.teacherSchedule.clear();
    this.classSchedule.clear();
    this.errors = [];
    this.warnings = [];

    const startTime = performance.now();

    try {
      // الخطوة 1: تحضير البيانات
      this.validateInput(config);

      // الخطوة 2: إنشاء الفترات الزمنية الفارغة
      this.createEmptySlots(config);

      // الخطوة 3: توزيع المواد
      this.distributeSubjects(config);

      // الخطوة 4: التحقق من التصادمات
      this.checkConflicts();

      const duration = performance.now() - startTime;

      return {
        success: this.errors.length === 0,
        schedule: this.getSchedule(),
        statistics: this.getStatistics(config),
        errors: this.errors,
        warnings: this.warnings,
        duration: duration,
        efficiency: this.calculateEfficiency(config)
      };
    } catch (error) {
      this.errors.push(`خطأ عام: ${error.message}`);
      return {
        success: false,
        schedule: {},
        errors: this.errors,
        warnings: this.warnings,
        duration: 0,
        efficiency: 0
      };
    }
  }

  /**
   * التحقق من صحة المدخلات
   */
  validateInput(config) {
    if (!config.classes || config.classes.length === 0) {
      throw new Error('لا توجد أقسام محددة');
    }

    if (!config.subjects || Object.keys(config.subjects).length === 0) {
      throw new Error('لا توجد مواد محددة');
    }

    if (!config.teachers || Object.keys(config.teachers).length === 0) {
      throw new Error('لا توجد أساتذة محددين');
    }

    if (!config.periods || config.periods < 4) {
      throw new Error('عدد الحصص يجب أن لا يقل عن 4');
    }
  }

  /**
   * إنشاء الفترات الزمنية الفارغة
   */
  createEmptySlots(config) {
    const days = 5; // الأحد إلى الخميس
    const periods = config.periods;

    for (let classId of config.classes) {
      for (let day = 0; day < days; day++) {
        for (let period = 0; period < periods; period++) {
          const slotId = `${classId}_${day}_${period}`;
          this.slots.set(slotId, {
            classId,
            day,
            period,
            subject: null,
            teacher: null,
            empty: true
          });
        }
      }
    }
  }

  /**
   * توزيع المواد على الفترات
   */
  distributeSubjects(config) {
    const subjectsList = Object.values(config.subjects);
    
    // ترتيب المواد حسب الصعوبة
    subjectsList.sort((a, b) => b.hoursRequired - a.hoursRequired);

    for (let subject of subjectsList) {
      const teachers = config.teachers[subject.id] || [];
      
      if (teachers.length === 0) {
        this.warnings.push(`المادة "${subject.name}" ب��ون أساتذة`);
        continue;
      }

      const hoursPerTeacher = Math.ceil(subject.hoursRequired / teachers.length);
      
      for (let teacher of teachers) {
        let assignedHours = 0;

        // البحث عن فترات متاحة للمعلم والقسم
        for (let [slotId, slot] of this.slots) {
          if (assignedHours >= hoursPerTeacher) break;

          if (slot.empty && 
              !this.isTeacherBusy(teacher.id, slot.day, slot.period) &&
              !this.isClassBusy(slot.classId, slot.day, slot.period)) {
            
            slot.subject = subject.name;
            slot.teacher = teacher.id;
            slot.empty = false;

            // تسجيل جدول المعلم
            const teacherKey = `${teacher.id}_${slot.day}_${slot.period}`;
            this.teacherSchedule.set(teacherKey, slotId);

            // تسجيل جدول القسم
            const classKey = `${slot.classId}_${slot.day}_${slot.period}`;
            this.classSchedule.set(classKey, slotId);

            assignedHours++;
          }
        }

        if (assignedHours < hoursPerTeacher) {
          this.warnings.push(
            `لم يتم توزيع جميع حصص المادة "${subject.name}" للمعلم "${teacher.id}"`
          );
        }
      }
    }
  }

  /**
   * التحقق من انشغال المعلم
   */
  isTeacherBusy(teacherId, day, period) {
    const key = `${teacherId}_${day}_${period}`;
    return this.teacherSchedule.has(key);
  }

  /**
   * التحقق من انشغال القسم
   */
  isClassBusy(classId, day, period) {
    const key = `${classId}_${day}_${period}`;
    return this.classSchedule.has(key);
  }

  /**
   * فحص التصادمات
   */
  checkConflicts() {
    // التحقق من عدم وجود معلم في مكانين في نفس الوقت
    const teacherConflicts = new Set();
    
    for (let [teacherTime, slotId] of this.teacherSchedule) {
      const count = Array.from(this.teacherSchedule.entries())
        .filter(([key]) => key.substring(0, key.lastIndexOf('_')) === 
                teacherTime.substring(0, teacherTime.lastIndexOf('_')))
        .length;
      
      if (count > 1) {
        teacherConflicts.add(slotId);
      }
    }

    if (teacherConflicts.size > 0) {
      this.errors.push(`وجدت ${teacherConflicts.size} تضاربات زمنية للأساتذة`);
    }
  }

  /**
   * الحصول على الجدول الكامل
   */
  getSchedule() {
    const schedule = {};
    
    for (let [slotId, slot] of this.slots) {
      if (!slot.empty) {
        schedule[slotId] = {
          classId: slot.classId,
          day: slot.day,
          period: slot.period,
          subject: slot.subject,
          teacher: slot.teacher
        };
      }
    }

    return schedule;
  }

  /**
   * حساب الإحصائيات
   */
  getStatistics(config) {
    const schedule = this.getSchedule();
    const totalSlots = config.classes.length * 5 * config.periods;
    const filledSlots = Object.keys(schedule).length;

    return {
      totalClasses: config.classes.length,
      totalSubjects: Object.keys(config.subjects).length,
      totalTeachers: Object.values(config.teachers)
        .reduce((sum, teachers) => sum + teachers.length, 0),
      totalSlots: totalSlots,
      filledSlots: filledSlots,
      emptySlots: totalSlots - filledSlots,
      efficiency: ((filledSlots / totalSlots) * 100).toFixed(2) + '%'
    };
  }

  /**
   * حساب كفاءة التوزيع
   */
  calculateEfficiency(config) {
    const schedule = this.getSchedule();
    const totalSlots = config.classes.length * 5 * config.periods;
    const filled = Object.keys(schedule).length;
    return ((filled / totalSlots) * 100).toFixed(2);
  }

  /**
   * تصدير إلى JSON
   */
  exportJSON(schedule, config) {
    return JSON.stringify({
      schedule,
      config: {
        classes: config.classes,
        subjects: Object.keys(config.subjects),
        periods: config.periods
      },
      timestamp: new Date().toISOString()
    }, null, 2);
  }

  /**
   * تصدير إلى CSV
   */
  exportCSV(schedule) {
    let csv = 'القسم,اليوم,الفترة,المادة,المعلم\n';
    
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

    for (let [slotId, slot] of Object.entries(schedule)) {
      csv += `${slot.classId},${days[slot.day]},${slot.period + 1},${slot.subject},${slot.teacher}\n`;
    }

    return csv;
  }
}

// إنشاء نسخة عامة
const scheduleGenerator = new ScheduleGenerator();
