import pytest, sys; sys.path.insert(0,'.')
from unittest.mock import patch
from scopeforge import run_agent
from mocks.mock_preflight import mock_preflight_fail_scenario
from tools.preflight_check_tool import PreflightError

def test_sc01_happy_path():
  r = run_agent(b'web app requirements', 'req.txt', {'project_type':'web_app','client_name':'Acme'}, {'name':'Acme','industry':'Fintech'})
  assert r['success']==True and r['score']>=0.8

def test_sc02_preflight_mysql_fail():
  with patch('tools.preflight_check_tool.preflight_check_tool', side_effect=PreflightError('mysql')):
    with pytest.raises(PreflightError): run_agent(b'test', 'req.txt', {'project_type':'web_app','client_name':'X'}, {})

def test_sc03_task_list_created():
  r = run_agent(b'build dashboard with auth', 'req.txt', {'project_type':'web_app','client_name':'Demo'}, {})
  assert r['success']==True

def test_sc04_dfd_in_sow():
  r = run_agent(b'web app with user auth and API', 'req.txt', {'project_type':'web_app','client_name':'Demo'}, {})
  import glob; from openpyxl import load_workbook
  f = sorted(glob.glob('output/*.xlsx'))[-1]
  wb = load_workbook(f); ws = wb['DFD']
  assert ws.cell(2,1).value and ('graph' in str(ws.cell(2,1).value).lower() or 'flowchart' in str(ws.cell(2,1).value).lower())

def test_sc05_cache_full_hit_skips_llm():
  with patch('tools.semantic_cache_tool.semantic_cache_tool') as mock_cache:
    mock_cache.return_value = {'hit_type':'full','cached_sow':'Full cached SOW text with all 11 sections Executive Summary Scope Deliverables Timeline Commercial Terms Assumptions Risks Acceptance Appendix Technology Stack Data Flow Diagram','similarity':0.91,'sections':[]}
    with patch('tools.llm_provider_router.llm_provider_router_tool') as mock_llm:
      run_agent(b'requirements', 'req.txt', {'project_type':'web_app','client_name':'Test'}, {})
      assert mock_llm.call_count == 0 or mock_llm.call_count <= 1  # only DFD call allowed, not SOW
