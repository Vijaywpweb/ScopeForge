CREATE DATABASE IF NOT EXISTS scopeforge_db;
USE scopeforge_db;

CREATE TABLE IF NOT EXISTS sow_audit (
  id VARCHAR(36) PRIMARY KEY,
  client VARCHAR(255),
  project_type VARCHAR(100),
  score FLOAT,
  attempts INT DEFAULT 1,
  cache_hit_type VARCHAR(20) DEFAULT 'miss',
  provider_used VARCHAR(50),
  model_used VARCHAR(100),
  cost_estimate FLOAT DEFAULT 0.0,
  generated_at DATETIME,
  run_id VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sow_audit_run_id (run_id),
  INDEX idx_sow_audit_client (client),
  INDEX idx_sow_audit_project_type (project_type)
);

CREATE TABLE IF NOT EXISTS pricing (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_type VARCHAR(100),
  client_tier VARCHAR(50),
  service_name VARCHAR(200),
  rate_per_day DECIMAL(10, 2),
  currency VARCHAR(10) DEFAULT 'USD',
  INDEX idx_pricing_project_type (project_type)
);

CREATE TABLE IF NOT EXISTS clients (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255),
  industry VARCHAR(100),
  tier VARCHAR(50) DEFAULT 'standard',
  contact_email VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  task_id VARCHAR(20) PRIMARY KEY,
  run_id VARCHAR(36) NOT NULL,
  title VARCHAR(255),
  description TEXT,
  agent VARCHAR(100),
  tool_ids JSON,
  expected_output_schema JSON,
  depends_on JSON,
  priority INT DEFAULT 1,
  status ENUM('pending', 'running', 'passed', 'failed', 'skipped') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tasks_run_id (run_id),
  INDEX idx_tasks_status (status)
);

CREATE TABLE IF NOT EXISTS task_validations (
  id VARCHAR(36) PRIMARY KEY,
  task_id VARCHAR(20) NOT NULL,
  run_id VARCHAR(36),
  phase ENUM('pre', 'post'),
  passed TINYINT(1),
  checks_run JSON,
  failures JSON,
  score FLOAT,
  action ENUM('proceed', 'retry', 'abort'),
  validated_at DATETIME,
  INDEX idx_task_validations_run_id (run_id)
);

INSERT INTO pricing (project_type, client_tier, service_name, rate_per_day, currency)
VALUES
  ('web_app', 'standard', 'Web Application Development', 800.00, 'USD'),
  ('mobile_app', 'standard', 'Mobile Application Development', 900.00, 'USD'),
  ('api', 'standard', 'API Development', 750.00, 'USD'),
  ('data_platform', 'standard', 'Data Platform Implementation', 1000.00, 'USD'),
  ('default', 'standard', 'General Software Development', 850.00, 'USD');
