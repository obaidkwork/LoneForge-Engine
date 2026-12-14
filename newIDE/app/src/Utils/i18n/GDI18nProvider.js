// @flow
import * as React from 'react';
import { I18nProvider } from '@lingui/react';
import { setupI18n } from '@lingui/core';
import { getTranslationFunction } from './getTranslationFunction';
import { EDITOR_LANGUAGE } from './EditorLanguage';
import { type I18n as I18nType } from '@lingui/core';
const gd = global.gd;

type Catalog = any;
type Catalogs = {
  [string]: Catalog,
};

type Props = {|
  children: React.Node,
|};

type State = {
  language: string,
  i18n: ?I18nType,
  catalogs: Catalogs,
};

export default class GDI18nProvider extends React.Component<Props, State> {
  state: State = {
    language: EDITOR_LANGUAGE,
    catalogs: {},
    i18n: null,
  };

  componentDidMount() {
    this._loadLanguage(EDITOR_LANGUAGE);
  }

  _loadCatalog = async (language: string): Promise<Catalogs> => {
    if (this.state.catalogs[language]) {
      return this.state.catalogs;
    }

    try {
      const [editorCatalog, extensionCatalog] = await Promise.all([
        import(/* webpackChunkName: "locales-en" */ '../../locales/en/messages'),
        import(/* webpackChunkName: "extension-locales-en" */ '../../locales/en/extension-messages'),
      ]);
      const catalog = {
        languageData: editorCatalog.languageData,
        messages: {
          ...extensionCatalog.messages,
          ...editorCatalog.messages,
        },
      };
      return { ...this.state.catalogs, [language]: catalog };
    } catch (error) {
      console.error('Error while loading language=' + language, error);
      return this.state.catalogs;
    }
  };

  async _loadLanguage(language: string) {
    const catalogs = await this._loadCatalog(language);
    this.setState(
      {
        language,
        catalogs,
        i18n: setupI18n({
          language: language,
          catalogs,
        }),
      },
      () => {
        const { i18n } = this.state;
        gd.getTranslation = getTranslationFunction(i18n);
        console.info(`Loaded "${language}" language`);
      }
    );
  }

  render(): any {
    const { i18n, catalogs, language } = this.state;
    const { children } = this.props;

    if (!i18n) return null; // Skip rendering when catalog isn't loaded.

    return (
      <I18nProvider i18n={i18n} language={language} catalogs={catalogs}>
        {children}
      </I18nProvider>
    );
  }
}
