import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import "./styles.css";
import { toast } from "react-toastify";
import { apiPost, getApiErrorMessage } from "../../api/client";
import CsvImportPreview from "../../components/CsvImportPreview/CsvImportPreview";
import { buildCsvPreview } from "../../utils/csvImport";

export default function Home() {
  const { sessionRefresh } = useOutletContext();
  const navigator = useNavigate();
  const location = useLocation();

  const [accountsText, setAccountsText] = useState("");
  const [csvRawText, setCsvRawText] = useState("");
  const [csvFileName, setCsvFileName] = useState("");
  const [csvPreview, setCsvPreview] = useState(null);

  useEffect(() => {
    document.title = `${import.meta.env.VITE_APP_TITLE}: Home`;
  }, []);

  useEffect(() => {
    if (location.state?.justLoggedIn) {
      setTimeout(() => {
        toast.success("Logged in successfully! Welcome back!", {
          position: "top-right",
          autoClose: 2000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
      }, 200);

      navigator(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigator]);

  const viewName = useRef(null);

  const currentLineCount = accountsText
    .split(/\r\n|\n|\r/)
    .filter((line) => line.trim() !== "").length;

  function extract_users(users) {
    return users.replace(/(\r\n|\n|\r)/g, "{:}");
  }

  function handleCsvSelection(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      const text = String(e.target.result || "");
      setCsvFileName(file.name);
      setCsvRawText(text);
      setCsvPreview(buildCsvPreview(text));
      input.value = "";
    };
    reader.onerror = function () {
      toast.error("Unable to read the selected CSV file.", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      input.value = "";
    };
    reader.readAsText(file);
  }

  function handleToggleSkipHeader(skipHeader) {
    if (!csvRawText) return;
    setCsvPreview(buildCsvPreview(csvRawText, skipHeader));
  }

  function handleApplyCsv(validEntries, mode) {
    const lines = validEntries.map((entry) => entry.formattedLine);
    if (mode === "append" && accountsText.trim() !== "") {
      setAccountsText((prev) => `${prev.trimEnd()}\n${lines.join("\n")}`);
    } else {
      setAccountsText(lines.join("\n"));
    }
    setCsvPreview(null);
    setCsvRawText("");
    setCsvFileName("");
    toast.success(`Loaded ${validEntries.length} student entries into the list.`, {
      position: "top-right",
      autoClose: 2500,
      closeOnClick: true,
      draggable: true,
      theme: "colored",
    });
  }

  function handleCancelCsv() {
    setCsvPreview(null);
    setCsvRawText("");
    setCsvFileName("");
  }

  function createView(event) {
    event.preventDefault();
    if (currentLineCount > 50) {
      toast.error("Max users per monitor is 50 users.", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      return;
    }

    const formEl = event.target;
    formEl.querySelectorAll("input, textarea, button").forEach((el) => (el.disabled = true));

    apiPost({
      service: "viewCreate",
      viewName: viewName.current.value,
      usersList: extract_users(accountsText),
    })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            navigator("/login");
            return;
          }
          toast.error(response.data.message, {
            position: "top-right",
            autoClose: 5000,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
          setTimeout(() => {
            formEl.querySelectorAll("input, textarea, button").forEach((el) => (el.disabled = false));
          }, 1000);
        } else {
          const newViewId = response.data.message;
          sessionRefresh();
          navigator("/w/" + newViewId);
        }
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error), {
          position: "top-right",
          autoClose: 5000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
        setTimeout(() => {
          formEl.querySelectorAll("input, textarea, button").forEach((el) => (el.disabled = false));
        }, 1000);
      });
  }

  return (
    <div className="container">
      <div className="section">
        <div className="section-card shadow">
          <div className="section-title">
            <i className="fa-solid fa-terminal"></i>New monitor
          </div>

          <div className="section-body">
            <form action="#" onSubmit={createView} className="fs-6">
              <div className="mb-3">
                <label htmlFor="viewName">Monitor name</label>
                <input
                  ref={viewName}
                  className="form-control mb-3"
                  type="text"
                  name="viewName"
                  id="viewName"
                  placeholder="enter unique name for your dashboard"
                  spellCheck="false"
                  autoComplete="off"
                  required
                />
              </div>
              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mt-2 mb-1">
                  <label htmlFor="usersList" className="mb-0">
                    Accounts list
                  </label>
                  <span
                    className={`badge ${
                      currentLineCount > 50 ? "text-bg-danger" : "text-bg-secondary"
                    }`}
                  >
                    {currentLineCount} / 50
                  </span>
                </div>
                <textarea
                  value={accountsText}
                  onChange={(e) => setAccountsText(e.target.value)}
                  className="form-control"
                  id="usersList"
                  rows="10"
                  placeholder="Follow one of these Formats:-
https://leetcode.com/u/example1
https://leetcode.com/u/example2,CUSTOM NAME
username
username,custom name
...
One account per line"
                  autoComplete="off"
                  spellCheck="false"
                  required
                ></textarea>
              </div>

              <CsvImportPreview
                fileName={csvFileName}
                preview={csvPreview}
                existingCount={currentLineCount}
                maxUsers={50}
                onToggleSkipHeader={handleToggleSkipHeader}
                onApply={handleApplyCsv}
                onCancel={handleCancelCsv}
              />

              <div className="mt-4 text-end">
                <input
                  type="file"
                  onChange={handleCsvSelection}
                  className="d-none"
                  id="csvFile"
                  accept=".csv,text/csv"
                />
                <button type="submit" className="btn btn-success">
                  <i className="fa-solid fa-plus"></i> Create
                </button>
                <button
                  type="button"
                  className="btn btn-primary ms-2"
                  onClick={() => {
                    document.getElementById("csvFile").click();
                  }}
                >
                  <i className="fa-solid fa-file-import"></i> Import from CSV
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
