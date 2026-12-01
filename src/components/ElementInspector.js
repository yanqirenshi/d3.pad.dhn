import React, { createContext, useContext, useMemo, useState } from 'react';
import Colonoscope from '@yanqirenshi/colonoscope';

// PAD要素クリック時のインスペクタ（@yanqirenshi/colonoscope）を、画面右に
// 1つだけ表示するための仕組み。アプリ全体で1回だけ<ElementInspectorProvider>
// をマウントし（assemblies/frames/Frame.js）、各PadDiagramは
// useElementInspector()で取得したselect関数をPad.jsのonElementClickとして
// 渡すだけでよい（クリックされた要素のdata自体は各painterがdata.
// onElementClick(data)として呼ぶ。painters/interactive.jsのattachClick参照）。
//
// select(data)のみ（第2引数省略）なら、下のbuildTabsが「概要／コード／
// データ」の3タブを自動生成する。select(data, tabs)のようにColonoscope
// ネイティブのtabs（ColonoscopeTab[]、{key, label, fields|content}[]）を
// 明示的に渡すと、そちらをそのまま使う（@yanqirenshi/colonoscope@0.3.2以降。
// DFD等、要素ごとに固定のタブ構成を持たせたい場合向け）。
const ElementInspectorContext = createContext(null);

// coreの直下フィールドのうち、値がプリミティブ（文字列/数値/真偽値）のものだけを
// 「概要」タブの読み取り専用フィールドとして機械的に列挙する。配列・オブジェクト
// （rows/whens/tasks/callee等、要素ごとに形が大きく異なるもの）は概要には出さず、
// 「データ」タブのJSON全体でのみ確認する。codeは専用の「コード」タブがあるため
// 除外する。
const OVERVIEW_LABELS = {
    detail: '種別', table: 'テーブル', description: '説明', file: 'ファイル',
    wbsId: 'WBS ID', targets: '代入先', value_text: '値', target: '代入先',
    arg: '引数', variable: 'ループ対象', label: 'ラベル', expanded: '展開状態',
};

function buildOverviewFields (core) {
    return Object.keys(core || {})
        .filter(key=> key!=='code')
        .filter(key=> {
            const value = core[key];
            return value!=null && typeof value!=='object';
        })
        .map(key=> ({ path: `core.${key}`, label: OVERVIEW_LABELS[key] || key, type: 'readonly' }));
}

const CODE_BLOCK_STYLE = {
    margin: 0, padding: 12, background: '#f5f5f5', borderRadius: 6,
    fontSize: 13, fontFamily: "ui-monospace, 'SFMono-Regular', Menlo, monospace",
    whiteSpace: 'pre-wrap', wordBreak: 'break-all', overflow: 'auto',
};

// クリックされたPAD要素のdataを、Colonoscopeへ渡す表示用オブジェクトへ変換する。
// dataそのもの（anchors/font/stroke等の描画用フィールドやredraw/onElementClick
// 関数を含む）は情報過多かつJSON化できないため、意味のある入力データである
// _core（各datamodelのnormalize()がそのまま保持している）だけを載せる。
// core自体もfieldsのpath（core.xxx）から辿れるよう、jsonへ潰さずそのまま残す。
function toTarget (data) {
    if (!data) return null;

    const core = (data._core !== undefined ? data._core : data) || {};
    const { code, ...rest } = core;
    return {
        _class: data._class,
        _id: data._id,
        core,
        code: code || null,
        json: JSON.stringify(rest, (key, value)=> (typeof value === 'function' ? undefined : value), 2),
    };
}

// 「概要／コード／データ」の3タブを組み立てる。コードを持たない要素
// （PARALLEL/FOREACH/CASE/SET_BLOCK自体等）では「コード」タブ自体を出さない。
function buildTabs (target) {
    const tabs = [
        { key: 'overview', label: '概要', fields: buildOverviewFields(target.core) },
    ];

    if (target.code) {
        tabs.push({ key: 'code', label: 'コード', content: (t)=> <pre style={CODE_BLOCK_STYLE}>{t.code}</pre> });
    }

    tabs.push({ key: 'data', label: 'データ', content: (t)=> <pre style={CODE_BLOCK_STYLE}>{t.json}</pre> });

    return tabs;
}

// widthはここでは固定しない。@yanqirenshi/colonoscope@0.2.0以降が自前で
// 幅（Colonoscopeのwidth/minWidth/maxWidth/resizable props、既定300/220/640/
// true）を持ち、左端のハンドルをドラッグして変更できるため、ここで固定幅を
// 指定するとその変更が見た目に反映されなくなる（内側のColonoscope自体は
// position:absoluteでこのラッパーを基準に配置されるため、ラッパー側は
// position:fixedの基準点（top/right/bottom）を提供するだけでよい）。
const WRAPPER_STYLE = {
    position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 9999,
};

const DEFAULT_PANEL_WIDTH = 300; // Colonoscopeのwidth既定値と合わせる

export function ElementInspectorProvider (props) {
    const [state, setState] = useState({ target: null, tabs: null });
    // Colonoscope自身が左端のハンドルドラッグで幅を管理するが、外側の
    // ラッパー（position:fixedの基準）はそれを知らないため、onWidthChangeで
    // 通知される値をここでも保持し、ラッパーの幅として使う（ずれると
    // Colonoscopeの右端が画面右端からはみ出す/隙間が空く）。
    const [panelWidth, setPanelWidth] = useState(DEFAULT_PANEL_WIDTH);

    const select = useMemo(()=> (data, customTabs)=> {
        const target = toTarget(data);
        if (!target) { setState({ target: null, tabs: null }); return; }
        setState({ target, tabs: customTabs || buildTabs(target) });
    }, []);

    const close = ()=> setState({ target: null, tabs: null });

    const target = state.target;

    return (
        <ElementInspectorContext.Provider value={select}>
          {props.children}

          {target && (
              <div style={{...WRAPPER_STYLE, width: panelWidth}}>
                <Colonoscope
                    target={target}
                    title={(t)=> t._class}
                    subtitle={(t)=> t._id!=null ? `id: ${t._id}` : undefined}
                    tabs={state.tabs}
                    width={panelWidth}
                    onWidthChange={setPanelWidth}
                    onClose={close}/>
              </div>
          )}
        </ElementInspectorContext.Provider>
    );
}

// PadDiagram.jsから呼ぶ。Providerの外（Provider未マウント）でも安全に動く
// よう、その場合はnullを返す（pad.onElementClick(null)で何もしない）。
export function useElementInspector () {
    return useContext(ElementInspectorContext);
}
