="w-4 h-4" /> حفظ الرقم السري الجديد
              </button>
            </form>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <h3 className="font-bold text-xs text-slate-200">بيانات المعلم والمنصة</h3>
              <input
                value={settings.teacher_name}
                onChange={(e) => setSettings((p) => ({ ...p, teacher_name: e.target.value }))}
                placeholder="اسم المعلم"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
              />
              <input
                value={settings.subject}
                onChange={(e) => setSettings((p) => ({ ...p, subject: e.target.value }))}
                placeholder="المادة الدراسية"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
              />
              <h3 className="font-bold text-xs text-amber-200 pt-2">بيانات التحويل الإلكتروني للكورسات المدفوعة</h3>
              <input
                value={settings.payment_phone || ''}
                onChange={(e) => setSettings((p) => ({ ...p, payment_phone: e.target.value }))}
                placeholder="رقم فودافون كاش / إنستاباي"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={settings.payment_instructions || ''}
                onChange={(e) => setSettings((p) => ({ ...p, payment_instructions: e.target.value }))}
                placeholder="تعليمات التحويل للطلاب"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold"
              >
                حفظ البيانات
              </button>
            </form>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-5">
        {notice && (
          <div
            className={`p-3 rounded-xl text-xs font-bold border ${
              noticeType === 'ok'
                ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200'
                : 'bg-rose-500/20 border-rose-400/30 text-rose-200'
            }`}
          >
            {notice}
          </div>
        )}

        {tab === 'monitor' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="glass-card rounded-2xl p-4">
                <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 live-dot" /> بيمتحن دلوقتي
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">{activeNow}</p>
              </div>
              <div className="glass-card rounded-2xl p-4">
                <p className="text-xs font-bold text-amber-300">لسه ما بدأش</p>
                <p className="text-3xl font-extrabold text-white mt-1">{notStartedCount}</p>
              </div>
              <div className="glass-card rounded-2xl p-4">
                <p className="text-xs font-bold text-indigo-300">سلّم الامتحان</p>
                <p className="text-3xl font-extrabold text-white mt-1">{submittedCount}</p>
              </div>
              <div className="glass-card rounded-2xl p-4">
                <p className="text-xs font-bold text-slate-300">إجمالي الطلاب</p>
                <p className="text-3xl font-extrabold text-white mt-1">{students.length}</p>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-sm sm:text-base">جلسات الطلاب المباشرة</h2>
                <button
                  onClick={loadAll}
                  className="px-3 py-1.5 rounded-lg bg-slate-800/80 text-xs font-bold flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> تحديث
                </button>
              </div>

              {sessions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  لا توجد جلسات امتحان نشطة حالياً. أول ما أي طالب يبدأ الامتحان بكوده هيظهر هنا لحظياً مع عدد الأسئلة المحلولة وتنبيهات الخروج من الشاشة.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-700/50 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-white">{studentName(sess.student_id)}</p>
                        <p className="text-[11px] text-slate-400">
                          {examTitle(sess.exam_id)} • {groupName(sess.group_id)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                            sess.status === 'in_progress'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-indigo-500/20 text-indigo-300'
                          }`}
                        >
                          {sess.status === 'in_progress' ? 'بيمتحن الآن' : `سلّم (${sess.score ?? 0}/${sess.total_questions})`}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-1 rounded-lg bg-slate-800 text-slate-200">
                          {sess.answered_count}/{sess.total_questions}
                        </span>
                        {sess.tab_warnings > 0 && (
                          <span className="text-[11px] font-bold px-2 py-1 rounded-lg bg-rose-500/20 text-rose-300 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> {sess.tab_warnings}
                          </span>
                        )}
                        {sess.status === 'in_progress' && (
                          <button
                            onClick={() => handleSendWarning(sess.student_id)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/30 text-[11px] font-bold"
                          >
                            إرسال تنبيه
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'groups' && (
          <div className="space-y-5">
            <div className="grid lg:grid-cols-2 gap-4">
              <form onSubmit={handleAddGroup} className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-300" /> إضافة مجموعة جديدة
                </h2>
                <input
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="اسم المجموعة (مثال: مجموعة سبت وثلاثاء 4م)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <select
                  value={gGrade}
                  onChange={(e) => setGGrade(e.target.value)}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <input
                  value={gDays}
                  onChange={(e) => setGDays(e.target.value)}
                  placeholder="الأيام (مثال: السبت والثلاثاء)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={gFrom}
                    onChange={(e) => setGFrom(e.target.value)}
                    placeholder="من الساعة"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                  />
                  <input
                    value={gTo}
                    onChange={(e) => setGTo(e.target.value)}
                    placeholder="إلى الساعة"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold"
                >
                  حفظ المجموعة
                </button>
              </form>

              <form onSubmit={handleAddStudent} className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-300" /> تسجيل طالب جديد (هاتف + رقم سري)
                </h2>
                <input
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="اسم الطالب بالكامل"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-emerald-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    dir="ltr"
                    value={sPhone}
                    onChange={(e) => setSPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm font-mono outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={sPassword}
                    onChange={(e) => setSPassword(e.target.value)}
                    placeholder="الرقم السري (مثال: 1234)"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm font-mono outline-none focus:border-emerald-400"
                  />
                </div>
                <select
                  value={sGroupId}
                  onChange={(e) => setSGroupId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-emerald-400"
                >
                  <option value="">اختر المجموعة</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.grade})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold"
                >
                  إضافة الطالب للمجموعة
                </button>
              </form>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.length === 0 ? (
                <div className="glass-card rounded-2xl p-6 text-xs text-slate-400 sm:col-span-2 lg:col-span-3">
                  لسه مفيش مجموعات — استخدم النموذج اللي فوق عشان تضيف أول مجموعة.
                </div>
              ) : (
                groups.map((g) => {
                  const gStudents = students.filter((s) => s.group_id === g.id);
                  const latestExam = exams.find((x) => x.group_id === g.id);
                  return (
                    <div key={g.id} className="glass-card rounded-2xl p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">
                            {g.grade} • جلسة #{g.session_number}
                          </span>
                          <h3 className="font-bold text-base mt-2">{g.name}</h3>
                          <p className="text-xs text-slate-400 mt-1">
                            {g.days} • من {g.time_from} إلى {g.time_to}
                          </p>
                          <p className="text-[11px] text-emerald-300 mt-1 font-bold">
                            عدد الطلاب: {gStudents.length}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteGroup(g.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                          title="حذف المجموعة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleBulkSend(g.id)}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" /> إرسال الأكواد
                        </button>
                        <button
                          onClick={() => handleRenewCodes(g.id, latestExam?.id || '')}
                          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> تجديد
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {students.length > 0 && (
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="font-extrabold text-sm">قائمة الطلاب ({students.length})</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-xs text-white">{s.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {s.phone} • {groupName(s.group_id)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleResetStudentPassword(s.id, s.name)}
                          className="px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-200 text-[10px] font-bold"
                          title="تغيير الرقم السري"
                        >
                          الرقم السري
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(s.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300"
                          title="حذف الطالب"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-5">
            <form onSubmit={handleAddContent} className="glass-card rounded-2xl p-5 space-y-3">
              <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-indigo-300" /> إضافة محتوى جديد (فيديو / لايف / كتاب / تصوير)
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { id: 'video', label: 'فيديو شرح', icon: Video },
                    { id: 'audio', label: 'صوت MP3', icon: Headphones },
                    { id: 'live', label: 'بث لايف', icon: Radio },
                    { id: 'book', label: 'كتاب PDF', icon: BookOpen },
                    { id: 'captured', label: 'تصوير / سبورة', icon: Camera },
                  ] as const
                ).map((k) => {
                  const Icon = k.icon;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setCKind(k.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                        cKind === k.id
                          ? 'bg-indigo-600/30 text-indigo-100 border-indigo-400/50'
                          : 'bg-slate-900/50 text-slate-300 border-slate-700/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {k.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="العنوان (مثال: شرح قانون أوم)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <input
                  value={cMeta}
                  onChange={(e) => setCMeta(e.target.value)}
                  placeholder="المدة أو عدد الصفحات (مثال: 42 دقيقة)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
              </div>

              <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-400/50 bg-indigo-500/10 py-3.5 px-3 text-xs font-bold text-indigo-100 cursor-pointer hover:bg-indigo-500/20">
                <Upload className="w-5 h-5 text-indigo-300" />
                <span>
                  {uploadingFile
                    ? 'جاري رفع الملف للمنصة...'
                    : cFile
                    ? `تم اختيار: ${cFile.name}`
                    : 'رفع ملف مباشرة من الجهاز (PDF / MP4 / MP3 / صورة)'}
                </span>
                <input
                  type="file"
                  accept="video/*,audio/*,application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => setCFile(e.target.files?.[0] || null)}
                />
              </label>
              <input
                value={cUrl}
                onChange={(e) => setCUrl(e.target.value)}
                placeholder="أو رابط خارجي اختياري (للفيديوهات الكبيرة أكبر من 50 ميجا أو البث المباشر)"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-xs outline-none focus:border-indigo-400"
              />

              <textarea
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                rows={2}
                placeholder="وصف مختصر (اختياري)"
                className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />

              <div className="grid sm:grid-cols-3 gap-3">
                <select
                  value={cScope}
                  onChange={(e) => {
                    const next = e.target.value as TargetScope;
                    setCScope(next);
                    if (next === 'grade') setCTargetId(GRADES[3]);
                    else if (next === 'group') setCTargetId(groups[0]?.id || '');
                    else setCTargetId(students[0]?.id || '');
                  }}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
                >
                  <option value="grade">تخصيص لصف كامل</option>
                  <option value="group">تخصيص لمجموعة محددة</option>
                  <option value="student">تخصيص لطالب واحد فقط</option>
                </select>

                <select
                  value={cTargetId}
                  onChange={(e) => setCTargetId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
                >
                  {cScope === 'grade' &&
                    GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  {cScope === 'group' && (
                    <>
                      <option value="">اختر المجموعة</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </>
                  )}
                  {cScope === 'student' && (
                    <>
                      <option value="">اختر الطالب</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </>
                  )}
                </select>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={cPaid}
                      onChange={(e) => setCPaid(e.target.checked)}
                      className="accent-indigo-500 w-4 h-4"
                    />
                    مدفوع
                  </label>
                  {cPaid && (
                    <input
                      type="number"
                      value={cPrice}
                      onChange={(e) => setCPrice(e.target.value)}
                      placeholder="السعر"
                      className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-sm"
                    />
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold"
              >
                نشر المحتوى
              </button>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {contents.length === 0 ? (
                <div className="glass-card rounded-2xl p-6 text-xs text-slate-400 sm:col-span-2 lg:col-span-3">
                  لا يوجد محتوى منشور بعد. أضف أول فيديو أو كتاب PDF أو بث لايف من النموذج أعلاه.
                </div>
              ) : (
                contents.map((item) => (
                  <div key={item.id} className="glass-card rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">
                            {KIND_LABELS[item.kind]}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              item.is_paid
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'bg-emerald-500/20 text-emerald-200'
                            }`}
                          >
                            {item.is_paid ? `${item.price} ج.م` : 'مجاني'}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm mt-2">{item.title}</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {targetLabel(item)} {item.meta ? `• ${item.meta}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteContent(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300"
                        title="حذف المحتوى"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.kind === 'live' && (
                      <button
                        onClick={() => handleToggleLive(item)}
                        className={`w-full py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                          item.is_live_now
                            ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-400/40'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        <Radio className="w-3.5 h-3.5" />
                        {item.is_live_now ? 'البث شغّال الآن (اضغط للإيقاف)' : 'تشغيل البث المباشر'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'exams' && (
          <div className="space-y-5">
            <div className="grid lg:grid-cols-2 gap-4">
              <form onSubmit={handleAddExam} className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-300" /> إنشاء امتحان جديد
                </h2>
                <input
                  value={eTitle}
                  onChange={(e) => setETitle(e.target.value)}
                  placeholder="عنوان الامتحان (مثال: اختبار الفصل الأول)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={eGroupId}
                    onChange={(e) => setEGroupId(e.target.value)}
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
                  >
                    <option value="">اختر المجموعة</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={eDuration}
                    onChange={(e) => setEDuration(e.target.value)}
                    placeholder="المدة بالدقائق"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eShuffleQ}
                      onChange={(e) => setEShuffleQ(e.target.checked)}
                      className="accent-indigo-500 w-4 h-4"
                    />
                    خلط ترتيب الأسئلة عشوائياً
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eShuffleO}
                      onChange={(e) => setEShuffleO(e.target.checked)}
                      className="accent-indigo-500 w-4 h-4"
                    />
                    خلط ترتيب الاختيارات
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold"
                >
                  إنشاء الامتحان
                </button>
              </form>

              <form onSubmit={handleAddQuestion} className="glass-card rounded-2xl p-5 space-y-2.5">
                <h2 className="font-extrabold text-sm">إضافة سؤال لامتحان</h2>
                <select
                  value={qExamId}
                  onChange={(e) => setQExamId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="">اختر الامتحان</option>
                  {exams.map((x) => (
                    <option key={x.id} value={x.id}>{x.title}</option>
                  ))}
                </select>
                <input
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="نص السؤال"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input value={qOpt0} onChange={(e) => setQOpt0(e.target.value)} placeholder="اختيار 1" className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs" />
                  <input value={qOpt1} onChange={(e) => setQOpt1(e.target.value)} placeholder="اختيار 2" className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs" />
                  <input value={qOpt2} onChange={(e) => setQOpt2(e.target.value)} placeholder="اختيار 3" className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs" />
                  <input value={qOpt3} onChange={(e) => setQOpt3(e.target.value)} placeholder="اختيار 4" className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs" />
                </div>
                <select
                  value={qCorrect}
                  onChange={(e) => setQCorrect(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2 text-xs"
                >
                  <option value={0}>الإجابة الصحيحة: اختيار 1</option>
                  <option value={1}>الإجابة الصحيحة: اختيار 2</option>
                  <option value={2}>الإجابة الصحيحة: اختيار 3</option>
                  <option value={3}>الإجابة الصحيحة: اختيار 4</option>
                </select>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold"
                >
                  حفظ السؤال
                </button>
              </form>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {exams.map((x) => {
                const qCount = questions.filter((q) => q.exam_id === x.id).length;
                const activeCodes = codes.filter((c) => c.exam_id === x.id && !c.used).length;
                return (
                  <div key={x.id} className="glass-card rounded-2xl p-4 space-y-3">
                    <div>
                      <h3 className="font-bold text-sm text-white">{x.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {groupName(x.group_id)} • {x.duration_min} د • {qCount} أسئلة
                      </p>
                      <p className="text-[11px] text-indigo-300 font-bold mt-1">
                        أكواد جلسة فعّالة الآن: {activeCodes}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRenewCodes(x.group_id, x.id)}
                        className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> توليد أكواد
                      </button>
                      <button
                        onClick={() => handleBulkSend(x.group_id)}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" /> إرسال جماعي
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAssignCustomExamCode} className="glass-card rounded-2xl p-5 space-y-3">
              <h2 className="font-extrabold text-sm flex items-center gap-1.5 text-amber-200">
                <KeyRound className="w-4 h-4" /> تعيين كود امتحان مخصص لطالب (مرة واحدة فقط)
              </h2>
              <p className="text-[11px] text-slate-300">
                كود الامتحان منفصل عن الرقم السري الثابت لدخول المنصة، ويُغلق تلقائياً بعد تسليم الامتحان. اتركه فارغاً لتوليد كود تلقائي.
              </p>
              <div className="grid sm:grid-cols-3 gap-2">
                <select
                  value={customCodeStudentId}
                  onChange={(e) => setCustomCodeStudentId(e.target.value)}
                  className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-xs text-white"
                >
                  <option value="">اختر الطالب</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>{st.name} ({st.phone})</option>
                  ))}
                </select>
                <select
                  value={customCodeExamId}
                  onChange={(e) => setCustomCodeExamId(e.target.value)}
                  className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-xs text-white"
                >
                  <option value="">اختر الامتحان</option>
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.title}</option>
                  ))}
                </select>
                <input
                  value={customCodeValue}
                  onChange={(e) => setCustomCodeValue(e.target.value)}
                  placeholder="اكتب الكود المخصص (عربي/إنجليزي)"
                  className="rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2.5 text-xs text-white text-center font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> حفظ الكود وإرساله للطالب
              </button>
            </form>

            {codes.filter((c) => !c.used).length > 0 && (
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="font-extrabold text-sm">الأكواد النشطة (صالح لامتحان واحد فقط)</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {codes
                    .filter((c) => !c.used)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-xs text-white">{studentName(c.student_id)}</p>
                          <p className="text-[11px] text-slate-400">
                            {examTitle(c.exam_id)} • جلسة #{c.session_number}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-200">
                          {c.code}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-sm text-white">طلبات الدفع بالتحويل الإلكتروني</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  رقم التحويل الحالي: <span className="text-amber-300 font-bold">{settings.payment_phone || 'غير محدد — أضفه من إعدادات المنصة'}</span>
                </p>
              </div>
              <button
                onClick={() => setSettingsOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600/40 border border-indigo-400/40 text-xs font-bold text-indigo-100"
              >
                تعديل رقم التحويل
              </button>
            </div>

            {payments.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-300">
                لا توجد طلبات دفع حالياً.
              </div>
            ) : (
              <div className="grid gap-3">
                {payments.map((req) => (
                  <div key={req.id} className="glass-card rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-white">
                          {studentName(req.student_id)} —{' '}
                          <span className="text-amber-300">{req.amount} ج.م</span>
                        </p>
                        <p className="text-xs text-slate-300">
                          الكورس: {contents.find((c) => c.id === req.content_id)?.title || 'محتوى'} • {req.method}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          من رقم: {req.sender_phone || '—'} • رقم العملية: {req.reference_code || '—'}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : req.status === 'rejected'
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {req.status === 'approved'
                          ? 'مفعّل ✓'
                          : req.status === 'rejected'
                          ? 'مرفوض'
                          : 'قيد المراجعة'}
                      </span>
                    </div>

                    {req.receipt_url && (
                      <a
                        href={req.receipt_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-xs font-bold text-indigo-300 underline"
                      >
                        عرض صورة الإيصال
                      </a>
                    )}

                    {req.status === 'pending' && (
                      <div className="flex gap-2 pt-2 border-t border-slate-700/50">
                        <button
                          onClick={() => handleReviewPayment(req, 'approved')}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> تفعيل الكورس للطالب
                        </button>
                        <button
                          onClick={() => handleReviewPayment(req, 'rejected')}
                          className="px-4 py-2 rounded-xl bg-rose-600/30 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> رفض
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'controls' && (
          <div className="glass-card rounded-2xl p-5 space-y-3 max-w-2xl">
            <h2 className="font-extrabold text-sm">إظهار / إخفاء أقسام شاشة الطالب</h2>
            <div className="space-y-2.5">
              {TOGGLE_ITEMS.map((item) => {
                const enabled = settings[item.key];
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-xs text-white">{item.label}</p>
                      <p className="text-[11px] text-slate-400">{item.desc}</p>
                    </div>
                    <button
                      onClick={() => handleToggleSetting(item.key)}
                      className={`w-12 h-7 rounded-full transition relative shrink-0 ${
                        enabled ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                      aria-label={item.label}
                    >
                      <span
                        className={`absolute top-1 w-5 h-5 rounded-full bg-white transition ${
                          enabled ? 'right-1' : 'right-6'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
