PORT ?= 8000
QUIET = nice -n 19 taskset -c 0,1
PY = bin/venv/bin/python

serve:
	python3 -m http.server $(PORT)

test: content play

content:
	python3 tests/content.py

play:
	PLAYWRIGHT_BROWSERS_PATH=$(CURDIR)/bin/browsers $(QUIET) $(PY) tests/play.py

tools:
	python3 -m venv bin/venv
	$(PY) -m pip install playwright==1.66.1
	PLAYWRIGHT_BROWSERS_PATH=$(CURDIR)/bin/browsers $(PY) -m playwright install --only-shell chromium

.PHONY: serve test content play tools
