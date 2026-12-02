CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('ATENDENTE','GESTOR') NOT NULL DEFAULT 'ATENDENTE',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(16) NOT NULL UNIQUE,
  type ENUM('SP','SG','SE') NOT NULL,
  seq SMALLINT NOT NULL,
  service_date DATE NOT NULL,
  status ENUM('EMITIDA','AGUARDANDO','CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO','ATENDIDA','NAO_COMPARECEU','DESCARTADA') NOT NULL,
  issued_at DATETIME NOT NULL,
  call1_at DATETIME NULL,
  call2_at DATETIME NULL,
  last_call_at DATETIME(3) NULL,
  start_at DATETIME NULL,
  end_at DATETIME NULL,
  counter TINYINT NULL,
  attendant_id INT NULL,
  UNIQUE KEY uq_day_type_seq (service_date, type, seq),
  KEY idx_queue (service_date, status, type, seq),
  CONSTRAINT fk_attendant FOREIGN KEY (attendant_id) REFERENCES users(id)
);
-- linha única usada como "trava" (mutex) para serializar emissão e chamada
CREATE TABLE IF NOT EXISTS queue_state (
  id TINYINT PRIMARY KEY,
  last_type CHAR(2) NULL,
  last_nonsp CHAR(2) NULL
);
INSERT IGNORE INTO queue_state (id) VALUES (1);
