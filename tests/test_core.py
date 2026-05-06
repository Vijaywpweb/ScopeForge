import pytest, os, sys; sys.path.insert(0,'.')
from config import MOCK_MODE; assert MOCK_MODE==True  # safety check

# Scoring
from tools.output_tools import cosine_similarity, keyword_coverage
def test_cosine_same(): assert cosine_similarity('hello world','hello world') >= 0.99
def test_cosine_empty(): assert cosine_similarity('text','') == 0.0
def test_kw_full(): cov,_,_,_ = keyword_coverage('authentication payments dashboard mysql','authentication payments dashboard mysql analytics reports'); assert cov >= 0.8
def test_kw_empty(): cov,missing,_,_ = keyword_coverage('authentication payments','hello world'); assert cov == 0.0 and len(missing) > 0

# Task validator
from mocks.mock_task_validator import mock_task_validator
def test_validator_pass(): r=mock_task_validator('post',force_fail=False); assert r['passed']==True and r['action']=='proceed'
def test_validator_fail(): r=mock_task_validator('post',force_fail=True); assert r['passed']==False and r['action']=='retry'
def test_validator_5_checks(): r=mock_task_validator('post'); assert len(r['checks_run'])==5

# Mock pipeline
from scopeforge import run_agent
def test_mock_run():
  result = run_agent(b'test requirements for web app', 'test.txt', {'project_type':'web_app','client_name':'TestCo'}, {'name':'TestCo','industry':'Tech'})
  assert result['success']==True
  assert result['score'] >= 0.8
  assert os.path.exists(result['file_path'])
def test_mock_run_has_tasks():
  result = run_agent(b'build a dashboard', 'req.txt', {'project_type':'web_app','client_name':'Demo'}, {})
  assert 'run_id' in result
def test_xlsx_7_sheets():
  import glob; from openpyxl import load_workbook
  files = sorted(glob.glob('output/*.xlsx'))
  assert len(files) > 0, 'No output file found'
  wb = load_workbook(files[-1])
  assert len(wb.sheetnames) == 7, f'Expected 7 sheets, got {wb.sheetnames}'
