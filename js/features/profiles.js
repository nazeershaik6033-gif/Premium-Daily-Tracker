// === PROFILES ===
function LogAllSheet({ selProfs, data, onLog, onCancel }) {
  const dStr = ts => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const [dt, sDt] = useState(Date.now());
  const [amts, sAmts] = useState(() => {
    const r = {};
    selProfs.forEach(p => {
      r[p.id] = p.amount > 0 ? String(p.amount) : "";
    });
    return r;
  });
  const allOk = selProfs.every(p => parseFloat(amts[p.id]) > 0);
  return t(Sht, {
    onClose: onCancel,
    children: o(Fragment, {
      children: [
        o("div", {
          className: "f ia",
          style: { gap: 10, marginBottom: 20 },
          children: [
            t("div", {
              style: {
                width: 44,
                height: 44,
                borderRadius: 13,
                background: c.ac + "22",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                flexShrink: 0
              },
              children: "⚡"
            }),
            o("div", {
              children: [
                t("div", {
                  style: { fontSize: 17, fontWeight: 700, color: c.tx },
                  children: `Log ${selProfs.length} expense${selProfs.length > 1 ? "s" : ""}`
                }),
                t("div", {
                  style: { fontSize: 11, color: c.tm, marginTop: 2 },
                  children: "All expenses will use the same date"
                })
              ]
            })
          ]
        }),
        o("div", {
          style: { marginBottom: 16 },
          children: [
            t("label", {
              style: {
                fontFamily: "var(--nf)",
                fontSize: 10,
                color: c.tm,
                letterSpacing: 1,
                display: "block",
                marginBottom: 6
              },
              children: "DATE (APPLIES TO ALL)"
            }),
            t("input", {
              type: "date",
              value: dStr(dt),
              onChange: e => {
                const [y, m, d] = e.target.value.split("-").map(Number);
                const x = new Date(dt);
                x.setFullYear(y, m - 1, d);
                sDt(x.getTime());
              },
              style: {
                width: "100%",
                background: c.sfg,
                border: `1px solid ${c.brs}`,
                borderRadius: 12,
                padding: "12px 14px",
                color: c.tx,
                fontSize: 14,
                outline: "none",
                fontFamily: "var(--tf)",
                colorScheme: "dark",
                boxSizing: "border-box"
              }
            })
          ]
        }),
        t("div", {
          style: { fontFamily: "var(--nf)", fontSize: 10, color: c.tm, letterSpacing: 1, marginBottom: 8 },
          children: "EXPENSES"
        }),
        o("div", {
          style: {
            background: c.sfg,
            borderRadius: 14,
            border: `1px solid ${c.brs}`,
            overflow: "hidden",
            marginBottom: 20
          },
          children: selProfs.map((p, i) => {
            const cat = co(p.category);
            const needsAmt = !p.amount;
            return o("div", {
              key: p.id,
              style: {
                padding: "12px 14px",
                borderBottom: i === selProfs.length - 1 ? "none" : `1px solid ${c.brs}`,
                display: "flex",
                alignItems: "center",
                gap: 10
              },
              children: [
                t("div", {
                  style: {
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: c.sf2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                    flexShrink: 0
                  },
                  children: cat.emoji
                }),
                o("div", {
                  className: "f1 minw0",
                  children: [
                    t("div", {
                      className: "tru",
                      style: { fontSize: 13, fontWeight: 600, color: c.tx },
                      children: p.merchant || p.payee || cat.label
                    }),
                    needsAmt &&
                      t("div", {
                        style: { fontFamily: "var(--nf)", fontSize: 9, color: c.ac, marginTop: 1 },
                        children: "enter amount →"
                      })
                  ]
                }),
                needsAmt
                  ? o("div", {
                      className: "f ia",
                      style: {
                        gap: 4,
                        background: c.sf2,
                        border: `1px solid ${!amts[p.id] ? c.ac + "66" : c.brs}`,
                        borderRadius: 9,
                        padding: "5px 9px",
                        flexShrink: 0
                      },
                      children: [
                        t("span", {
                          style: { color: c.td, fontFamily: "var(--nf)", fontSize: 13 },
                          children: data.currency
                        }),
                        t("input", {
                          type: "text",
                          inputMode: "decimal",
                          value: amts[p.id],
                          onChange: ev =>
                            sAmts(a => ({ ...a, [p.id]: ev.target.value.replace(/[^\d.]/g, "") })),
                          placeholder: "0",
                          style: {
                            width: 60,
                            background: "transparent",
                            border: "none",
                            outline: "none",
                            color: c.tx,
                            fontSize: 14,
                            fontFamily: "var(--nf)"
                          }
                        })
                      ]
                    })
                  : t("div", {
                      style: {
                        fontFamily: "var(--nf)",
                        fontSize: 14,
                        fontWeight: 600,
                        color: c.tx,
                        flexShrink: 0
                      },
                      children: fm(p.amount, data.currency)
                    })
              ]
            });
          })
        }),
        t("button", {
          disabled: !allOk,
          onClick: () => {
            const expenses = selProfs.map(p => ({
              type: "expense",
              amount: parseFloat(amts[p.id]),
              currency: data.currency,
              accountId: p.cardId ? null : p.accountId || (data.accounts[0] && data.accounts[0].id),
              cardId: p.cardId || null,
              category: p.category,
              subcategory: p.subcategory || null,
              merchant: p.merchant || null,
              payee: p.payee || null,
              note: p.note || null,
              needWant: p.needWant || catNW(p.category),
              date: dt,
              source: "profile"
            }));
            onLog(expenses);
          },
          className: "w100 act98 tr",
          style: {
            padding: "16px 0",
            background: allOk ? c.ac : c.sf2,
            color: allOk ? c.onAc || "#0a0a0a" : c.tm,
            borderRadius: 14,
            fontWeight: 600,
            fontSize: 15,
            letterSpacing: 0.3,
            border: "none"
          },
          children: allOk
            ? `Log ${selProfs.length} expense${selProfs.length > 1 ? "s" : ""}`
            : "Enter missing amounts"
        })
      ]
    })
  });
}
function Profs({ data, onClose, onAdd, onEdit, onUse, onDelete, onReorder, onLogMany, onFillCats }) {
  const [reorder, setReorder] = useState(false);
  const [localProfs, setLocalProfs] = useState(data.profiles);
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const dragRef = useRef({ active: false });
  const [multi, sMulti] = useState(false);
  const [sel, sSel] = useState(new Set());
  const [showLA, sShowLA] = useState(false);
  const [fillMsg, sFillMsg] = useState(null);
  useEffect(() => setLocalProfs(data.profiles), [data.profiles]);
  useEffect(() => {
    if (!fillMsg) return;
    const tm = setTimeout(() => sFillMsg(null), 2500);
    return () => clearTimeout(tm);
  }, [fillMsg]);
  const pDrop = () => {
    const { startIdx, lastOver } = dragRef.current;
    dragRef.current = { active: false };
    if (startIdx != null && lastOver != null && startIdx !== lastOver) {
      const lp = [...localProfs];
      const [itm] = lp.splice(startIdx, 1);
      lp.splice(lastOver, 0, itm);
      setLocalProfs(lp);
      onReorder && onReorder(lp);
    }
    setDragIdx(null);
    setOverIdx(null);
  };
  return o("div", {
    style: { padding: `8px ${GUT}px 32px` },
    children: [
      t(SH, {
        title: t("em", { children: "Quick profiles" }),
        onBack: onClose,
        right: o("div", {
          className: "f ia",
          style: { gap: 8 },
          children: [
            !multi &&
              !reorder &&
              onFillCats &&
              t("button", {
                onClick: () => {
                  const n = onFillCats();
                  sFillMsg(
                    n > 0
                      ? `Added ${n} categor${n === 1 ? "y" : "ies"}`
                      : "All categories already have a profile"
                  );
                },
                title: "Add a zero-amount quick profile for every category that doesn't have one yet",
                className: "act90 trt",
                style: {
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: "transparent",
                  color: c.tm,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none"
                },
                children: t(Sparkles, { size: 16 })
              }),
            data.profiles.length > 0 &&
              t("button", {
                onClick: () => {
                  sMulti(m => !m);
                  sSel(new Set());
                  setReorder(false);
                },
                className: "act90 trt",
                style: {
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: multi ? c.ac + "22" : "transparent",
                  color: multi ? c.ac : c.tm,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: multi ? `1px solid ${c.ac}44` : "none"
                },
                children: t(Check, { size: 16 })
              }),
            !multi &&
              data.profiles.length > 1 &&
              t("button", {
                onClick: () => setReorder(r => !r),
                className: "act90 trt",
                style: {
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: reorder ? c.ac + "22" : "transparent",
                  color: reorder ? c.ac : c.tm,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: reorder ? `1px solid ${c.ac}44` : "none"
                },
                children: t(ArrowUpDown, { size: 16 })
              }),
            !multi &&
              t("button", {
                onClick: onAdd,
                className: "act90 trt",
                style: {
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: c.ac,
                  color: c.onAc || "#0a0a0a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none"
                },
                children: t(Plus, { size: 20, strokeWidth: 2.5 })
              })
          ]
        })
      }),
      fillMsg &&
        o("div", {
          style: {
            marginBottom: 14,
            padding: "10px 14px",
            background: c.ac + "14",
            border: `1px solid ${c.ac}40`,
            borderRadius: 12,
            fontSize: 12,
            color: c.tx,
            textAlign: "center"
          },
          children: fillMsg
        }),
      data.profiles.length === 0
        ? t(ES, {
            title: t("em", { children: "no quick profiles" }),
            subtitle: "Save repeating expenses for one-tap entry",
            cta: "+ Add profile",
            onCta: onAdd
          })
        : reorder
          ? o("div", {
              style: { marginTop: 16 },
              children: [
                t("div", {
                  style: {
                    fontFamily: "var(--nf)",
                    fontSize: 9,
                    color: c.tm,
                    letterSpacing: 1,
                    marginBottom: 12
                  },
                  children: "DRAG TO REORDER"
                }),
                o("div", {
                  style: { display: "flex", flexDirection: "column", gap: 8 },
                  onPointerDown: e => {
                    const g = e.target.closest("[data-grip-idx]");
                    if (!g) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const idx = parseInt(g.getAttribute("data-grip-idx"));
                    dragRef.current = { active: true, startIdx: idx, lastOver: idx };
                    setDragIdx(idx);
                    setOverIdx(idx);
                  },
                  onPointerMove: e => {
                    if (!dragRef.current.active) return;
                    const its = e.currentTarget.querySelectorAll("[data-item-idx]");
                    for (let k = 0; k < its.length; k++) {
                      const r = its[k].getBoundingClientRect();
                      if (e.clientY >= r.top && e.clientY <= r.bottom) {
                        if (dragRef.current.lastOver !== k) {
                          dragRef.current.lastOver = k;
                          setOverIdx(k);
                        }
                        break;
                      }
                    }
                  },
                  onPointerUp: pDrop,
                  onPointerCancel: () => {
                    dragRef.current = { active: false };
                    setDragIdx(null);
                    setOverIdx(null);
                  },
                  children: localProfs.map((p, i) => {
                    const cat = co(p.category);
                    return o("div", {
                      key: p.id,
                      className: "f ia",
                      style: {
                        background: overIdx === i && dragIdx !== i ? c.ac + "15" : c.sf,
                        border: `1px solid ${overIdx === i && dragIdx !== i ? c.ac : c.brs}`,
                        borderRadius: 14,
                        padding: "12px 14px",
                        gap: 10,
                        opacity: dragIdx === i ? 0.45 : 1,
                        transition: "all 0.15s"
                      },
                      "data-item-idx": i,
                      children: [
                        t("div", {
                          style: {
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            background: c.sf2,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 18
                          },
                          children: cat.emoji
                        }),
                        o("div", {
                          className: "f1 minw0",
                          children: [
                            t("div", {
                              className: "tru",
                              style: { fontSize: 13, fontWeight: 600, color: c.tx },
                              children: p.merchant || p.payee || cat.label
                            }),
                            !p.amount &&
                              t("span", {
                                style: { fontFamily: "var(--nf)", fontSize: 9, color: c.ac },
                                children: "ask each time"
                              })
                          ]
                        }),
                        t("div", {
                          "data-grip-idx": i,
                          style: { color: c.td, cursor: "grab", touchAction: "none", padding: "4px 6px" },
                          children: t(GripV, { size: 18 })
                        })
                      ]
                    });
                  })
                })
              ]
            })
          : o(Fragment, {
              children: [
                t("div", {
                  style: {
                    background: c.sfg,
                    borderRadius: 18,
                    border: `1px solid ${c.brs}`,
                    overflow: "hidden"
                  },
                  children: data.profiles.map((p, i) => {
                    const cat = co(p.category);
                    const acc = data.accounts.find(a => a.id === p.accountId);
                    const card = (data.cards || []).find(cr => cr.id === p.cardId);
                    const sub = p.subcategory || p.note || "";
                    if (multi) {
                      const isSel = sel.has(p.id);
                      return o("button", {
                        key: p.id,
                        onClick: () =>
                          sSel(s => {
                            const ns = new Set(s);
                            ns.has(p.id) ? ns.delete(p.id) : ns.add(p.id);
                            return ns;
                          }),
                        className: "w100 trc",
                        style: {
                          gap: 10,
                          padding: "14px 16px",
                          borderBottom: i === data.profiles.length - 1 ? "none" : `1px solid ${c.brs}`,
                          display: "flex",
                          alignItems: "center",
                          background: isSel ? c.ac + "12" : "transparent",
                          border: "none"
                        },
                        children: [
                          t("div", {
                            style: {
                              width: 22,
                              height: 22,
                              borderRadius: 999,
                              border: `2px solid ${isSel ? c.ac : c.brs}`,
                              background: isSel ? c.ac : "transparent",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                              transition: "all 150ms"
                            },
                            children: isSel
                              ? t(Check, { size: 12, color: "#0a0a0a", strokeWidth: 3 })
                              : null
                          }),
                          t("div", {
                            style: {
                              width: 36,
                              height: 36,
                              borderRadius: 10,
                              background: c.sf2,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 18,
                              flexShrink: 0
                            },
                            children: cat.emoji
                          }),
                          o("div", {
                            className: "f1 minw0 tl",
                            children: [
                              o("div", {
                                className: "f ia",
                                style: { gap: 6, flexWrap: "wrap" },
                                children: [
                                  t("div", {
                                    className: "tru",
                                    style: { fontSize: 14, fontWeight: 600, color: c.tx },
                                    children: p.merchant || p.payee || cat.label
                                  }),
                                  !p.amount &&
                                    t("span", {
                                      style: {
                                        fontFamily: "var(--nf)",
                                        fontSize: 9,
                                        color: c.ac,
                                        background: c.ac + "18",
                                        padding: "2px 6px",
                                        borderRadius: 999,
                                        flexShrink: 0
                                      },
                                      children: "ask"
                                    })
                                ]
                              }),
                              o("div", {
                                style: {
                                  fontSize: 11,
                                  color: c.tm,
                                  marginTop: 3,
                                  display: "flex",
                                  gap: 4,
                                  flexWrap: "wrap"
                                },
                                children: [
                                  acc && t("span", { children: acc.emoji + " " + acc.name }),
                                  card && t("span", { children: (acc ? "· " : "") + "💳 " + card.name }),
                                  sub &&
                                    t("span", {
                                      className: "tru",
                                      style: { maxWidth: 120 },
                                      children: (acc || card ? "· " : "") + sub
                                    })
                                ]
                              })
                            ]
                          }),
                          p.amount > 0 &&
                            t("div", {
                              style: {
                                fontFamily: "var(--nf)",
                                fontSize: 13,
                                fontWeight: 600,
                                color: c.tx,
                                flexShrink: 0
                              },
                              children: fm(p.amount, p.currency || data.currency)
                            })
                        ]
                      });
                    }
                    return o("div", {
                      key: p.id,
                      className: "f ia",
                      style: {
                        gap: 10,
                        padding: "14px 16px",
                        borderBottom: i === data.profiles.length - 1 ? "none" : `1px solid ${c.brs}`
                      },
                      children: [
                        t("div", {
                          style: {
                            width: 40,
                            height: 40,
                            borderRadius: 12,
                            background: c.sf2,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 18,
                            flexShrink: 0
                          },
                          children: cat.emoji
                        }),
                        o("div", {
                          className: "f1 minw0",
                          children: [
                            o("div", {
                              className: "f ia",
                              style: { gap: 6, flexWrap: "wrap" },
                              children: [
                                t("div", {
                                  className: "tru",
                                  style: { fontSize: 14, fontWeight: 600, color: c.tx },
                                  children: p.merchant || p.payee || cat.label
                                }),
                                !p.amount &&
                                  t("span", {
                                    style: {
                                      fontFamily: "var(--nf)",
                                      fontSize: 9,
                                      color: c.ac,
                                      background: c.ac + "18",
                                      padding: "2px 6px",
                                      borderRadius: 999,
                                      flexShrink: 0
                                    },
                                    children: "ask"
                                  })
                              ]
                            }),
                            o("div", {
                              style: {
                                fontSize: 11,
                                color: c.tm,
                                marginTop: 3,
                                display: "flex",
                                gap: 4,
                                flexWrap: "wrap"
                              },
                              children: [
                                acc && t("span", { children: acc.emoji + " " + acc.name }),
                                card && t("span", { children: (acc ? "· " : "") + "💳 " + card.name }),
                                sub &&
                                  t("span", {
                                    className: "tru",
                                    style: { maxWidth: 120 },
                                    children: (acc || card ? "· " : "") + sub
                                  })
                              ]
                            })
                          ]
                        }),
                        t("button", {
                          onClick: () => onUse(p),
                          className: "act90 trt",
                          style: {
                            padding: "6px 12px",
                            background: c.ac,
                            color: c.onAc || "#0a0a0a",
                            borderRadius: 8,
                            fontSize: 11,
                            fontWeight: 600,
                            border: "none",
                            flexShrink: 0
                          },
                          children: "USE"
                        }),
                        t("button", {
                          onClick: () => onEdit(p),
                          style: {
                            padding: "5px 7px",
                            background: c.sf2,
                            border: `1px solid ${c.brs}`,
                            borderRadius: 8,
                            color: c.td,
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                          },
                          children: t(Pencil, { size: 13 })
                        }),
                        t("button", {
                          onClick: () => onDelete(p.id),
                          style: {
                            padding: "4px",
                            background: "transparent",
                            border: "none",
                            color: c.tm,
                            flexShrink: 0
                          },
                          children: t(X, { size: 13 })
                        })
                      ]
                    });
                  })
                }),
                multi &&
                  sel.size > 0 &&
                  o("div", {
                    style: { position: "sticky", bottom: 0, paddingTop: 12, background: c.bg },
                    children: [
                      multi &&
                        sel.size > 0 &&
                        o("div", {
                          style: {
                            marginBottom: 4,
                            fontFamily: "var(--nf)",
                            fontSize: 10,
                            color: c.tm,
                            letterSpacing: 0.5,
                            textAlign: "center"
                          },
                          children: `${sel.size} selected`
                        }),
                      t("button", {
                        onClick: () => sShowLA(true),
                        className: "w100 act98 tr",
                        style: {
                          padding: "16px 0",
                          background: c.ac,
                          color: c.onAc || "#0a0a0a",
                          borderRadius: 14,
                          fontWeight: 700,
                          fontSize: 15,
                          letterSpacing: 0.3,
                          border: "none"
                        },
                        children: `Log ${sel.size} expense${sel.size > 1 ? "s" : ""}  →`
                      })
                    ]
                  }),
                showLA &&
                  t(LogAllSheet, {
                    selProfs: data.profiles.filter(p => sel.has(p.id)),
                    data,
                    onLog: es => {
                      onLogMany && onLogMany(es);
                      sShowLA(false);
                      sMulti(false);
                      sSel(new Set());
                    },
                    onCancel: () => sShowLA(false)
                  })
              ]
            })
    ]
  });
}

function QuickPicker({data,onUse,onClose,onManage,onCreateProfile}){const[q,sQ]=useState("");const ql=q.trim().toLowerCase();const match = p => {
  if (!ql) return true;
  const cat = co(p.category);
  return [p.merchant, p.payee, p.note, p.subcategory, cat.label].some(s =>
    (s || "").toLowerCase().includes(ql)
  );
};const expProfs=data.profiles.filter(p=>(!p.type||p.type==="expense")&&match(p));const incProfs=data.profiles.filter(p=>p.type==="income"&&match(p));const ProfChip = ({ p }) => {
  const cat = co(p.category);
  return o("button", {
    onClick: () => {
      onUse(p);
      onClose();
    },
    className: "act95 trt f ia",
    style: {
      gap: 8,
      padding: "10px 14px",
      background: c.sf,
      border: `1px solid ${c.brs}`,
      borderRadius: 12,
      flexShrink: 0,
      textAlign: "left"
    },
    children: [
      t("span", { style: { fontSize: 18 }, children: cat.emoji }),
      o("div", {
        children: [
          t("div", {
            style: {
              fontSize: 12,
              fontWeight: 600,
              color: c.tx,
              maxWidth: 110,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            },
            children: p.merchant || p.payee || cat.label
          }),
          p.amount > 0 &&
            t("div", {
              style: { fontSize: 10, fontFamily: "var(--nf)", color: c.tm },
              children: fm(p.amount, p.currency || data.currency)
            })
        ]
      })
    ]
  });
};return t(Sht,{onClose,children:o(Fragment,{children:[o("div", {
  className: "f ia jb",
  style: { marginBottom: 16 },
  children: [
    t("div", { style: { fontFamily: c.hf, fontSize: 20, fontWeight: 700, color: c.tx }, children: "Quick" }),
    t("button", {
      onClick: onManage,
      style: {
        background: "transparent",
        border: "none",
        color: c.ac,
        fontSize: 12,
        fontFamily: "var(--nf)",
        letterSpacing: 0.5,
        cursor: "pointer"
      },
      children: "Manage →"
    })
  ]
}),data.profiles.length > 0 &&
o("div", {
  className: "f ia",
  style: {
    gap: 8,
    background: c.sfg,
    border: `1px solid ${c.brs}`,
    borderRadius: 12,
    padding: "10px 12px",
    marginBottom: 16
  },
  children: [
    t(Srch, { size: 15, color: c.tm }),
    t("input", {
      value: q,
      onChange: e => sQ(e.target.value),
      placeholder: "Filter by name or word…",
      style: {
        flex: 1,
        background: "transparent",
        border: "none",
        outline: "none",
        color: c.tx,
        fontSize: 14,
        fontFamily: "var(--tf)",
        minWidth: 0
      }
    }),
    q &&
      t("button", {
        onClick: () => sQ(""),
        style: { background: "transparent", border: "none", color: c.tm, display: "flex", flexShrink: 0 },
        children: t(X, { size: 14 })
      })
  ]
}),incProfs.length > 0 &&
o("div", {
  style: { marginBottom: 16 },
  children: [
    t("div", {
      style: { fontFamily: "var(--nf)", fontSize: 9, color: c.mt, letterSpacing: 1, marginBottom: 8 },
      children: "INCOME"
    }),
    t("div", {
      className: "f sx",
      style: { gap: 8, overflowX: "auto", paddingBottom: 4 },
      children: incProfs.map(p => t(ProfChip, { key: p.id, p }))
    })
  ]
}),expProfs.length > 0 &&
o("div", {
  style: { marginBottom: 8 },
  children: [
    t("div", {
      style: { fontFamily: "var(--nf)", fontSize: 9, color: c.co, letterSpacing: 1, marginBottom: 8 },
      children: "EXPENSE"
    }),
    t("div", {
      className: "f sx",
      style: { gap: 8, overflowX: "auto", paddingBottom: 4 },
      children: expProfs.map(p => t(ProfChip, { key: p.id, p }))
    })
  ]
}),data.profiles.length === 0 &&
t("div", {
  style: { padding: "14px 0 4px", textAlign: "center", color: c.tm, fontSize: 13, lineHeight: 1.45 },
  children: "No quick profiles yet — turn one of your repeat expenses below into one."
}),data.profiles.length > 0 &&
ql &&
expProfs.length === 0 &&
incProfs.length === 0 &&
t("div", {
  style: { padding: "20px 0", textAlign: "center", color: c.tm, fontSize: 13 },
  children: `No profiles match "${q}"`
}),
    // Building a profile from scratch means retyping something already in your history, so the
    // fastest route is offered right here: your most-repeated recent spends, one tap to save.
    onCreateProfile&&(()=>{
      const known=new Set(data.profiles.map(p=>[(p.merchant||p.payee||"").trim().toLowerCase(),p.category].join("|")));
      const seen=new Map();
      for(const e of (data.expenses||[])){
        if(e.type!=="expense"||e.archived)continue;
        const name=(e.merchant||e.payee||"").trim();
        if(!name)continue;
        const key=[name.toLowerCase(),e.category].join("|");
        if(known.has(key))continue;
        const prev=seen.get(key);
        if(prev){prev.count++;prev.total+=e.amount||0;if(e.date>prev.date)prev.date=e.date}
        else seen.set(key,{key,name,category:e.category,subcategory:e.subcategory||null,accountId:e.accountId||null,cardId:e.cardId||null,needWant:e.needWant||null,currency:e.currency,count:1,total:e.amount||0,date:e.date});
      }
      const sugg=[...seen.values()]
        .filter(x=>!ql||x.name.toLowerCase().includes(ql)||co(x.category).label.toLowerCase().includes(ql))
        .sort((a,b)=>b.count-a.count||b.date-a.date).slice(0,6);
      if(!sugg.length)return null;
      return o("div",{style:{marginTop:18,paddingTop:16,borderTop:`1px solid ${c.brs}`},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:3},children:"BUILD FROM A RECENT EXPENSE"}),
        t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:10,lineHeight:1.4},children:"Tap to save it as a quick profile — amount, category and account come along."}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:sugg.map(x=>{const cat=co(x.category);const avg=Math.round((x.total/x.count)*100)/100;return o("button",{key:x.key,onClick:()=>onCreateProfile({type:"expense",amount:avg,currency:x.currency||data.currency,accountId:x.accountId,cardId:x.cardId,category:x.category,subcategory:x.subcategory,merchant:x.name,payee:null,note:null,needWant:x.needWant||catNW(x.category)}),className:"w100 act95 trt f ia",style:{gap:10,padding:"10px 12px",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,textAlign:"left"},children:[
          t("span",{style:{fontSize:17,flexShrink:0},children:cat.emoji}),
          o("div",{className:"f1 minw0",children:[
            t("div",{className:"tru",style:{fontSize:12.5,color:c.tx,fontWeight:500},children:x.name}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.4,marginTop:2},children:`${cat.label.toUpperCase()} · ${x.count}×`}),
          ]}),
          t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,flexShrink:0},children:fm(avg,x.currency||data.currency)}),
          t("span",{style:{fontSize:15,color:c.ac,flexShrink:0,lineHeight:1},children:"＋"}),
        ]})})}),
      ]});
    })(),
  ]})})}
function NewProf({ data, onSave, onCancel, editing, preset }) {
  const iE = !!editing;
  const npFirst = useRef(true);
  const [typ, sTyp] = useState(iE ? editing.type || "expense" : preset?.type || "expense");
  const cats = typ === "income" ? ciAll() : ceAll();
  const ucr = (data.cards || []).filter(c2 => !c2.isExternal);
  const [n, sN] = useState(iE ? editing.merchant || editing.payee || "" : preset?.merchant || ""),
    [am, sAm] = useState(iE ? String(editing.amount) : ""),
    [ct, sCt] = useState(iE ? editing.category : preset?.category || (cats[0] && cats[0].id) || "food"),
    [sc, sSc] = useState((iE && editing.subcategory) || null),
    [aId, sAId] = useState(
      iE
        ? editing.accountId || (data.accounts[0] && data.accounts[0].id)
        : data.accounts[0] && data.accounts[0].id
    ),
    [cId, sCId] = useState((iE && editing.cardId) || null),
    [mop, sMop] = useState(iE ? (editing.cardId ? "card" : "account") : "account"),
    [nt, sNt] = useState((iE && editing.note) || ""),
    [nw, sNw] = useState(
      iE
        ? editing.needWant || catNW(editing.category)
        : catNW(preset?.category || (cats[0] && cats[0].id) || "food")
    );
  useEffect(() => {
    if (npFirst.current) {
      npFirst.current = false;
      return;
    }
    if (!iE) {
      const nc = typ === "income" ? ciAll() : ceAll();
      sCt((nc[0] && nc[0].id) || "food");
      sSc(null);
      if (typ === "expense") sNw(catNW((nc[0] && nc[0].id) || "food"));
    }
  }, [typ]);
  const va = !!n.trim();
  const selCat = cats.find(x => x.id === ct);
  const subs = selCat?.subs || [];
  return o("div", {
    style: { padding: "8px 0 32px" },
    children: [
      t(SH, { title: t("em", { children: iE ? "Edit profile" : "New profile" }), onBack: onCancel }),
      o("div", {
        style: { padding: "0 24px" },
        children: [
          o("div", {
            style: { marginBottom: 14 },
            children: [
              t("div", {
                style: {
                  fontFamily: "var(--nf)",
                  fontSize: 10,
                  color: c.tm,
                  letterSpacing: 1,
                  marginBottom: 8
                },
                children: "TYPE"
              }),
              o("div", {
                className: "f",
                style: {
                  gap: 4,
                  padding: 4,
                  background: c.sfg,
                  borderRadius: 12,
                  border: `1px solid ${c.brs}`
                },
                children: [
                  o("button", {
                    onClick: () => sTyp("expense"),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "10px 0",
                      background: typ === "expense" ? c.co + "26" : "transparent",
                      color: typ === "expense" ? c.tx : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: typ === "expense" ? 700 : 400,
                      border: "none"
                    },
                    children: "💸 Expense"
                  }),
                  o("button", {
                    onClick: () => sTyp("income"),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "10px 0",
                      background: typ === "income" ? c.mt + "26" : "transparent",
                      color: typ === "income" ? c.tx : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: typ === "income" ? 700 : 400,
                      border: "none"
                    },
                    children: "💚 Income"
                  })
                ]
              })
            ]
          }),
          t(FI, {
            label: typ === "income" ? "Profile name / Source" : "Profile name / Merchant",
            value: n,
            onChange: sN,
            placeholder: typ === "income" ? "e.g., Monthly salary" : "e.g., Morning coffee"
          }),
          o("div", {
            style: { marginTop: 14 },
            children: [
              o("div", {
                className: "f ia jb",
                style: { marginBottom: 6 },
                children: [
                  t("label", {
                    style: { fontFamily: "var(--nf)", fontSize: 10, color: c.tm, letterSpacing: 1 },
                    children: "AMOUNT"
                  }),
                  !am &&
                    t("span", {
                      style: { fontFamily: "var(--nf)", fontSize: 9, color: c.ac, letterSpacing: 0.5 },
                      children: "leave blank → asked each time"
                    })
                ]
              }),
              o("div", {
                className: "f ia",
                style: {
                  gap: 8,
                  background: c.sfg,
                  border: `1px solid ${am ? c.brs : c.ac + "44"}`,
                  borderRadius: 12,
                  padding: "12px 14px"
                },
                children: [
                  t("span", {
                    style: { color: c.td, fontFamily: "var(--nf)", fontSize: 18 },
                    children: data.currency
                  }),
                  t("input", {
                    type: "text",
                    inputMode: "decimal",
                    value: am,
                    onChange: e => sAm(e.target.value.replace(/[^\d.]/g, "")),
                    placeholder: "0 (optional)",
                    style: {
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      outline: "none",
                      color: c.tx,
                      fontSize: 18,
                      fontFamily: "var(--nf)"
                    }
                  })
                ]
              })
            ]
          }),
          o("div", {
            style: { marginTop: 14 },
            children: [
              t("div", {
                style: {
                  fontFamily: "var(--nf)",
                  fontSize: 10,
                  color: c.tm,
                  letterSpacing: 1,
                  marginBottom: 8
                },
                children: typ === "income" ? "TO ACCOUNT / CARD" : "MODE OF PAYMENT"
              }),
              o("div", {
                className: "f",
                style: {
                  gap: 4,
                  padding: 4,
                  background: c.sfg,
                  borderRadius: 12,
                  border: `1px solid ${c.brs}`
                },
                children: [
                  o("button", {
                    onClick: () => sMop("account"),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "10px 0",
                      gap: 6,
                      background: mop === "account" ? c.ac : "transparent",
                      color: mop === "account" ? c.onAc || "#0a0a0a" : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: mop === "account" ? 700 : 400,
                      border: "none"
                    },
                    children: "🏦 Account"
                  }),
                  o("button", {
                    onClick: () => sMop("card"),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "10px 0",
                      gap: 6,
                      background: mop === "card" ? c.ac : "transparent",
                      color: mop === "card" ? c.onAc || "#0a0a0a" : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: mop === "card" ? 700 : 400,
                      border: "none"
                    },
                    children: "💳 Card"
                  })
                ]
              })
            ]
          }),
          mop === "account" &&
            o("div", {
              style: { marginTop: 14 },
              children: [
                t("div", {
                  style: {
                    fontFamily: "var(--nf)",
                    fontSize: 10,
                    color: c.tm,
                    letterSpacing: 1,
                    marginBottom: 8
                  },
                  children: "ACCOUNT"
                }),
                t("div", {
                  className: "f sx",
                  style: { gap: 8, overflowX: "auto" },
                  children: data.accounts.map(a => {
                    const ac2 = aId === a.id;
                    return o("button", {
                      key: a.id,
                      onClick: () => sAId(a.id),
                      className: "act95 tr f ia",
                      style: {
                        gap: 8,
                        padding: "10px 12px",
                        background: ac2 ? c.sf3 : c.sf,
                        border: `1px solid ${ac2 ? c.ac : c.brs}`,
                        borderRadius: 11,
                        flexShrink: 0,
                        fontSize: 13,
                        color: ac2 ? c.tx : c.td,
                        fontWeight: ac2 ? 500 : 400
                      },
                      children: [t("span", { children: a.emoji }), t("span", { children: a.name })]
                    });
                  })
                })
              ]
            }),
          mop === "card" &&
            o("div", {
              style: { marginTop: 14 },
              children: [
                t("div", {
                  style: {
                    fontFamily: "var(--nf)",
                    fontSize: 10,
                    color: c.tm,
                    letterSpacing: 1,
                    marginBottom: 8
                  },
                  children: "CREDIT / DEBIT CARD"
                }),
                ucr.length === 0
                  ? t("div", {
                      style: {
                        padding: "14px 16px",
                        background: c.sfg,
                        borderRadius: 12,
                        border: `1px solid ${c.brs}`,
                        fontSize: 12,
                        color: c.tm,
                        textAlign: "center"
                      },
                      children: "No cards added yet. Go to Cards section to add one."
                    })
                  : t("div", {
                      className: "f sx",
                      style: { gap: 8, overflowX: "auto" },
                      children: ucr.map(cr => {
                        const ac2 = cId === cr.id;
                        return o("button", {
                          key: cr.id,
                          onClick: () => sCId(cr.id),
                          className: "act95 tr f ia",
                          style: {
                            gap: 8,
                            padding: "10px 12px",
                            background: ac2 ? c.sf3 : c.sf,
                            border: `1px solid ${ac2 ? c.ac : c.brs}`,
                            borderRadius: 11,
                            flexShrink: 0,
                            fontSize: 13,
                            color: ac2 ? c.tx : c.td,
                            fontWeight: ac2 ? 500 : 400
                          },
                          children: [
                            t("span", { style: { fontSize: 14 }, children: "💳" }),
                            t("span", { children: cr.name }),
                            cr.last4 &&
                              o("span", {
                                style: { fontFamily: "var(--nf)", fontSize: 10, color: c.tm },
                                children: ["··", cr.last4]
                              })
                          ]
                        });
                      })
                    })
              ]
            }),
          o("div", {
            style: { marginTop: 14 },
            children: [
              t("label", {
                style: {
                  fontFamily: "var(--nf)",
                  fontSize: 10,
                  color: c.tm,
                  letterSpacing: 1,
                  display: "block",
                  marginBottom: 6
                },
                children: "CATEGORY"
              }),
              t("div", {
                className: "g g3",
                style: { gap: 8 },
                children: cats.map(x => {
                  const ac2 = ct === x.id;
                  return o("button", {
                    key: x.id,
                    onClick: () => {
                      sCt(x.id);
                      sSc(null);
                      if (typ === "expense") sNw(catNW(x.id));
                    },
                    className: "act95 tr f fc ia",
                    style: {
                      gap: 4,
                      padding: "12px 0",
                      background: ac2 ? c.sf3 : c.sf,
                      border: `1px solid ${ac2 ? c.ac : c.brs}`,
                      borderRadius: 12
                    },
                    children: [
                      t("span", { style: { fontSize: 20 }, children: x.emoji }),
                      t("span", {
                        style: {
                          fontSize: 10.5,
                          color: ac2 ? c.tx : c.td,
                          fontWeight: ac2 ? 500 : 400,
                          textAlign: "center",
                          lineHeight: 1.2
                        },
                        children: x.label
                      })
                    ]
                  });
                })
              })
            ]
          }),
          subs.length > 0 &&
            o("div", {
              style: { marginTop: 12 },
              children: [
                t("label", {
                  style: {
                    fontFamily: "var(--nf)",
                    fontSize: 10,
                    color: c.tm,
                    letterSpacing: 1,
                    display: "block",
                    marginBottom: 6
                  },
                  children: "SUBCATEGORY"
                }),
                t("div", {
                  className: "f sx",
                  style: { gap: 6, overflowX: "auto" },
                  children: [
                    o("button", {
                      key: "none",
                      onClick: () => sSc(null),
                      className: "act95 tr",
                      style: {
                        padding: "7px 12px",
                        background: !sc ? c.sf3 : c.sf,
                        border: `1px solid ${!sc ? c.ac : c.brs}`,
                        borderRadius: 999,
                        flexShrink: 0,
                        fontSize: 12,
                        color: !sc ? c.tx : c.td
                      },
                      children: "None"
                    }),
                    ...subs.map(s =>
                      o("button", {
                        key: s,
                        onClick: () => sSc(s),
                        className: "act95 tr",
                        style: {
                          padding: "7px 12px",
                          background: sc === s ? c.sf3 : c.sf,
                          border: `1px solid ${sc === s ? c.ac : c.brs}`,
                          borderRadius: 999,
                          flexShrink: 0,
                          fontSize: 12,
                          color: sc === s ? c.tx : c.td
                        },
                        children: s
                      })
                    )
                  ]
                })
              ]
            }),
          o("div", {
            style: { marginTop: 14 },
            children: [
              t(FI, { label: "Note (optional)", value: nt, onChange: sNt, placeholder: "e.g., before gym" })
            ]
          }),
          typ === "expense" &&
            o("div", {
              style: { marginTop: 14 },
              children: [
                t("div", {
                  style: {
                    fontFamily: "var(--nf)",
                    fontSize: 10,
                    color: c.tm,
                    letterSpacing: 1,
                    marginBottom: 8
                  },
                  children: "NEED / WANT"
                }),
                o("div", {
                  className: "f",
                  style: {
                    gap: 4,
                    padding: 4,
                    background: c.sfg,
                    borderRadius: 12,
                    border: `1px solid ${c.brs}`
                  },
                  children: ["need", "want"].map(k => {
                    const on = nw === k,
                      col = NW_META[k].color;
                    return o("button", {
                      key: k,
                      onClick: () => sNw(k),
                      className: "act95 tr f ia jc",
                      style: {
                        flex: 1,
                        padding: "10px 0",
                        gap: 6,
                        background: on ? col + "26" : "transparent",
                        color: on ? c.tx : c.td,
                        borderRadius: 9,
                        fontSize: 13,
                        fontWeight: on ? 700 : 400,
                        border: "none"
                      },
                      children: (k === "need" ? "🧷 " : "✨ ") + NW_META[k].label
                    });
                  })
                })
              ]
            }),
          t("button", {
            disabled: !va,
            onClick: () =>
              onSave({
                ...(iE ? { id: editing.id } : {}),
                type: typ,
                amount: parseFloat(am) || 0,
                currency: data.currency,
                accountId: mop === "card" ? null : aId,
                cardId: mop === "card" ? cId || null : null,
                category: ct,
                subcategory: sc || null,
                merchant: n.trim(),
                note: nt.trim() || null,
                needWant: typ === "expense" ? nw : null
              }),
            className: "w100 act98 tr",
            style: {
              marginTop: 24,
              padding: "16px 0",
              background: va ? c.ac : c.sf2,
              color: va ? c.onAc || "#0a0a0a" : c.tm,
              borderRadius: 14,
              fontWeight: 600,
              fontSize: 15,
              letterSpacing: 0.3,
              border: "none"
            },
            children: va ? (iE ? "Save changes" : "Save profile") : "Enter a name"
          })
        ]
      })
    ]
  });
}

// === USE PROFILE CONFIRM SHEET ===
function UseProf({ profile, data, onSave, onCancel }) {
  const isInc = profile.type === "income";
  const cat = co(profile.category);
  const hasAmt = profile.amount > 0;
  const ucr = (data.cards || []).filter(c2 => !c2.isExternal);
  const [am, sAm] = useState(hasAmt ? String(profile.amount) : "");
  const [nt, sNt] = useState(profile.note || "");
  const [aId, sAId] = useState(profile.accountId || (data.accounts[0] && data.accounts[0].id));
  const [cId, sCId] = useState(profile.cardId || null);
  const [mop, sMop] = useState(profile.cardId ? "card" : "account");
  const [dt, sDt] = useState(Date.now());
  const [nw, sNw] = useState(profile.needWant || catNW(profile.category));
  const va = parseFloat(am) > 0 && (mop === "card" ? !!cId : !!aId);
  const dStr = ts => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  return t(Sht, {
    onClose: onCancel,
    children: o(Fragment, {
      children: [
        o("div", {
          className: "f ia",
          style: { gap: 12, marginBottom: 20 },
          children: [
            t("div", {
              style: {
                width: 48,
                height: 48,
                borderRadius: 14,
                background: isInc ? c.mt + "22" : c.sf2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                flexShrink: 0
              },
              children: cat.emoji
            }),
            o("div", {
              children: [
                t("div", {
                  style: { fontSize: 17, fontWeight: 700, color: c.tx },
                  children: profile.merchant || profile.payee || cat.label
                }),
                o("div", {
                  style: { fontSize: 11, color: c.tm, marginTop: 3, display: "flex", gap: 4 },
                  children: [
                    t("span", {
                      style: {
                        color: isInc ? c.mt : c.co,
                        fontFamily: "var(--nf)",
                        fontSize: 9,
                        letterSpacing: 0.5
                      },
                      children: isInc ? "INCOME" : "EXPENSE"
                    }),
                    t("span", { children: "· " + cat.label }),
                    profile.subcategory && t("span", { children: "· " + profile.subcategory })
                  ]
                })
              ]
            })
          ]
        }),
        o("div", {
          style: { marginBottom: 14 },
          children: [
            o("div", {
              className: "f ia jb",
              style: { marginBottom: 6 },
              children: [
                t("label", {
                  style: { fontFamily: "var(--nf)", fontSize: 10, color: c.tm, letterSpacing: 1 },
                  children: "AMOUNT"
                }),
                !am &&
                  t("span", {
                    style: { fontFamily: "var(--nf)", fontSize: 9, color: c.ac, letterSpacing: 0.3 },
                    children: "required"
                  })
              ]
            }),
            o("div", {
              className: "f ia",
              style: {
                gap: 8,
                background: c.sfg,
                border: `1px solid ${!am ? c.ac + "66" : c.brs}`,
                borderRadius: 12,
                padding: "12px 14px"
              },
              children: [
                t("span", {
                  style: { color: c.td, fontFamily: "var(--nf)", fontSize: 18 },
                  children: data.currency
                }),
                t("input", {
                  type: "text",
                  inputMode: "decimal",
                  autoFocus: !hasAmt,
                  value: am,
                  onChange: e => sAm(e.target.value.replace(/[^\d.]/g, "")),
                  placeholder: "0",
                  style: {
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: c.tx,
                    fontSize: 22,
                    fontFamily: "var(--nf)",
                    fontWeight: 600
                  }
                })
              ]
            })
          ]
        }),
        o("div", {
          style: { marginBottom: 14 },
          children: [
            t("label", {
              style: {
                fontFamily: "var(--nf)",
                fontSize: 10,
                color: c.tm,
                letterSpacing: 1,
                display: "block",
                marginBottom: 6
              },
              children: "DATE"
            }),
            t("input", {
              type: "date",
              value: dStr(dt),
              onChange: e => {
                const [y, m, d] = e.target.value.split("-").map(Number);
                const x = new Date(dt);
                x.setFullYear(y, m - 1, d);
                sDt(x.getTime());
              },
              style: {
                width: "100%",
                background: c.sfg,
                border: `1px solid ${c.brs}`,
                borderRadius: 12,
                padding: "12px 14px",
                color: c.tx,
                fontSize: 14,
                outline: "none",
                fontFamily: "var(--tf)",
                colorScheme: "dark",
                boxSizing: "border-box"
              }
            })
          ]
        }),
        t(FI, {
          label: "Note (optional)",
          value: nt,
          onChange: sNt,
          placeholder: profile.note ? "" : "e.g. note for this entry"
        }),
        !isInc &&
          o("div", {
            style: { marginTop: 14 },
            children: [
              t("div", {
                style: {
                  fontFamily: "var(--nf)",
                  fontSize: 10,
                  color: c.tm,
                  letterSpacing: 1,
                  marginBottom: 8
                },
                children: "NEED / WANT"
              }),
              o("div", {
                className: "f",
                style: {
                  gap: 4,
                  padding: 4,
                  background: c.sfg,
                  borderRadius: 12,
                  border: `1px solid ${c.brs}`,
                  marginBottom: 0
                },
                children: ["need", "want"].map(k => {
                  const on = nw === k,
                    col = NW_META[k].color;
                  return o("button", {
                    key: k,
                    onClick: () => sNw(k),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "10px 0",
                      gap: 6,
                      background: on ? col + "26" : "transparent",
                      color: on ? c.tx : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: on ? 700 : 400,
                      border: "none"
                    },
                    children: (k === "need" ? "🧷 " : "✨ ") + NW_META[k].label
                  });
                })
              })
            ]
          }),
        o("div", {
          style: { marginTop: 14 },
          children: [
            t("div", {
              style: {
                fontFamily: "var(--nf)",
                fontSize: 10,
                color: c.tm,
                letterSpacing: 1,
                marginBottom: 8
              },
              children: isInc ? "TO ACCOUNT" : "PAY FROM"
            }),
            o("div", {
              className: "f",
              style: {
                gap: 4,
                padding: 4,
                background: c.sfg,
                borderRadius: 12,
                border: `1px solid ${c.brs}`,
                marginBottom: 10
              },
              children: [
                o("button", {
                  onClick: () => sMop("account"),
                  className: "act95 tr f ia jc",
                  style: {
                    flex: 1,
                    padding: "9px 0",
                    background: mop === "account" ? c.ac : "transparent",
                    color: mop === "account" ? c.onAc || "#0a0a0a" : c.td,
                    borderRadius: 9,
                    fontSize: 13,
                    fontWeight: mop === "account" ? 700 : 400,
                    border: "none"
                  },
                  children: "🏦 Account"
                }),
                !isInc &&
                  o("button", {
                    onClick: () => sMop("card"),
                    className: "act95 tr f ia jc",
                    style: {
                      flex: 1,
                      padding: "9px 0",
                      background: mop === "card" ? c.ac : "transparent",
                      color: mop === "card" ? c.onAc || "#0a0a0a" : c.td,
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: mop === "card" ? 700 : 400,
                      border: "none"
                    },
                    children: "💳 Card"
                  })
              ]
            }),
            mop === "account" &&
              t("div", {
                className: "f sx",
                style: { gap: 8, overflowX: "auto" },
                children: data.accounts.map(a => {
                  const ac2 = aId === a.id;
                  return o("button", {
                    key: a.id,
                    onClick: () => sAId(a.id),
                    className: "act95 tr f ia",
                    style: {
                      gap: 8,
                      padding: "9px 12px",
                      background: ac2 ? c.sf3 : c.sf,
                      border: `1px solid ${ac2 ? c.ac : c.brs}`,
                      borderRadius: 11,
                      flexShrink: 0,
                      fontSize: 13,
                      color: ac2 ? c.tx : c.td,
                      fontWeight: ac2 ? 500 : 400
                    },
                    children: [t("span", { children: a.emoji }), t("span", { children: a.name })]
                  });
                })
              }),
            !isInc &&
              mop === "card" &&
              (ucr.length === 0
                ? t("div", {
                    style: {
                      padding: "10px 14px",
                      background: c.sfg,
                      borderRadius: 12,
                      border: `1px solid ${c.brs}`,
                      fontSize: 12,
                      color: c.tm,
                      textAlign: "center"
                    },
                    children: "No cards added yet."
                  })
                : t("div", {
                    className: "f sx",
                    style: { gap: 8, overflowX: "auto" },
                    children: ucr.map(cr => {
                      const ac2 = cId === cr.id;
                      return o("button", {
                        key: cr.id,
                        onClick: () => sCId(cr.id),
                        className: "act95 tr f ia",
                        style: {
                          gap: 8,
                          padding: "9px 12px",
                          background: ac2 ? c.sf3 : c.sf,
                          border: `1px solid ${ac2 ? c.ac : c.brs}`,
                          borderRadius: 11,
                          flexShrink: 0,
                          fontSize: 13,
                          color: ac2 ? c.tx : c.td,
                          fontWeight: ac2 ? 500 : 400
                        },
                        children: [
                          t("span", { style: { fontSize: 14 }, children: "💳" }),
                          t("span", { children: cr.name }),
                          cr.last4 &&
                            o("span", {
                              style: { fontFamily: "var(--nf)", fontSize: 10, color: c.tm },
                              children: ["··", cr.last4]
                            })
                        ]
                      });
                    })
                  }))
          ]
        }),
        t("button", {
          disabled: !va,
          onClick: () =>
            onSave({
              type: isInc ? "income" : "expense",
              amount: parseFloat(am),
              currency: data.currency,
              accountId: mop === "card" ? null : aId,
              cardId: isInc ? null : mop === "card" ? cId || null : null,
              category: profile.category,
              subcategory: profile.subcategory || null,
              merchant: profile.merchant || null,
              payee: profile.payee || null,
              note: nt.trim() || null,
              needWant: isInc ? null : nw,
              date: dt,
              source: "profile"
            }),
          className: "w100 act98 tr",
          style: {
            marginTop: 20,
            padding: "16px 0",
            background: va ? c.ac : c.sf2,
            color: va ? c.onAc || "#0a0a0a" : c.tm,
            borderRadius: 14,
            fontWeight: 600,
            fontSize: 15,
            letterSpacing: 0.3,
            border: "none"
          },
          children: va
            ? isInc
              ? "Log income"
              : "Log expense"
            : parseFloat(am) > 0
              ? "Select an account"
              : "Enter amount"
        })
      ]
    })
  });
};

// === TRANSFER ===
// `editing` is a normalised {rowId,fromId,toId,amount,date,note} for an existing
// transfer -- App resolves the two legs before handing it over.
