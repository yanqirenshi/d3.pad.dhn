// PAD要素レジストリ。要素の_classごとに{datamodel, painter}のクラスを保持する。
// Pad.js（本体の縦積みレイアウト）と painters/Foreach.js（本体行の振り分け
// 描画。行としてCOMMANDだけでなくPARALLEL等も入れ子にできるようにするため、
// Pad.jsと同じレジストリを参照する）の両方から使う。
//
// NOTE: registry.js ⇄ datamodels/Foreach.js ⇄ painters/Foreach.js は
// 循環参照になるが、ELEMENTSの実利用はどちらも関数内（実行時）でのみ行う
// ため問題ない（モジュール評価順序に依存しない）。
import Terminal from './datamodels/Terminal.js';
import TerminalPainter from './painters/Terminal.js';
import Assignment from './datamodels/Assignment.js';
import AssignmentPainter from './painters/Assignment.js';
import GenerateWkname from './datamodels/GenerateWkname.js';
import GenerateWknamePainter from './painters/GenerateWkname.js';
import Command from './datamodels/Command.js';
import CommandPainter from './painters/Command.js';
import Execute from './datamodels/Execute.js';
import ExecutePainter from './painters/Execute.js';
import Sql from './datamodels/Sql.js';
import SqlPainter from './painters/Sql.js';
import Export from './datamodels/Export.js';
import ExportPainter from './painters/Export.js';
import ExportPlain from './datamodels/ExportPlain.js';
import ExportPlainPainter from './painters/ExportPlain.js';
import ExportWk from './datamodels/ExportWk.js';
import ExportWkPainter from './painters/ExportWk.js';
import ExportWkPlain from './datamodels/ExportWkPlain.js';
import ExportWkPlainPainter from './painters/ExportWkPlain.js';
import Parallel from './datamodels/Parallel.js';
import ParallelPainter from './painters/Parallel.js';
import Foreach from './datamodels/Foreach.js';
import ForeachPainter from './painters/Foreach.js';
import Case from './datamodels/Case.js';
import CasePainter from './painters/Case.js';
import SetBlock from './datamodels/SetBlock.js';
import SetBlockPainter from './painters/SetBlock.js';
import Connector from './datamodels/Connector.js';
import ConnectorPainter from './painters/Connector.js';

const ELEMENTS = {
    TERMINAL:     { datamodel: Terminal,     painter: TerminalPainter },
    ASSIGNMENT:   { datamodel: Assignment,   painter: AssignmentPainter },
    GENERATE_WKNAME: { datamodel: GenerateWkname, painter: GenerateWknamePainter },
    COMMAND:      { datamodel: Command,      painter: CommandPainter },
    EXECUTE:      { datamodel: Execute,      painter: ExecutePainter },
    SQL:          { datamodel: Sql,          painter: SqlPainter },
    EXPORT:       { datamodel: Export,       painter: ExportPainter },
    EXPORT_PLAIN: { datamodel: ExportPlain,  painter: ExportPlainPainter },
    EXPORT_WK:    { datamodel: ExportWk,     painter: ExportWkPainter },
    EXPORT_WK_PLAIN: { datamodel: ExportWkPlain, painter: ExportWkPlainPainter },
    PARALLEL:     { datamodel: Parallel,     painter: ParallelPainter },
    FOREACH:      { datamodel: Foreach,      painter: ForeachPainter },
    CASE:         { datamodel: Case,         painter: CasePainter },
    SET_BLOCK:    { datamodel: SetBlock,     painter: SetBlockPainter },
    CONNECTOR:    { datamodel: Connector,    painter: ConnectorPainter },
};

export default ELEMENTS;
