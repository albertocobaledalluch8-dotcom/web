# encoding: utf-8
# Genera los CV (Word y PDF) y las etiquetas <meta> de la web a partir de content/*.json.
# Uso, desde esta carpeta:  ruby build.rb
# Necesita Microsoft Word para crear los PDF.
require 'json'
require 'fileutils'
require 'tmpdir'
require 'cgi'

Encoding.default_external = Encoding::UTF_8
ROOT = File.expand_path(__dir__)
Dir.chdir(ROOT)

def esc(s) CGI.escapeHTML(s) end

# ---------- etiquetas de la web ----------
def write_meta(t)
  m, url = t['meta'], t['meta']['url'].to_s
  tags = ["<title>#{esc m['title']}</title>",
          %(<meta name="description" content="#{esc m['description']}">),
          %(<meta property="og:type" content="website">),
          %(<meta property="og:title" content="#{esc m['title']}">),
          %(<meta property="og:description" content="#{esc m['description']}">),
          %(<meta property="og:site_name" content="#{esc t['person']['name']}">),
          %(<meta property="og:locale" content="es_ES">),
          %(<meta property="og:locale:alternate" content="en_GB">)]
  unless url.empty?
    url = url.chomp('/') + '/'
    tags << %(<link rel="canonical" href="#{esc url}">) << %(<meta property="og:url" content="#{esc url}">)
    tags << %(<meta property="og:image" content="#{esc url}assets/og.png">) << %(<meta name="twitter:card" content="summary_large_image">)
  end
  html = File.read('index.html')
  html = html.sub(/(<!-- meta:inicio.*?-->\n).*?(<!-- meta:fin -->)/m) { $1 + tags.join("\n") + "\n" + $2 }
  File.write('index.html', html)
end

# ---------- Word ----------
W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
HEAD = %(<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n)
TEXT_WIDTH = 9638 # A4 menos dos márgenes de 2 cm, en twips

def run(text, bold: false, italic: false)
  %(<w:r><w:rPr>#{'<w:b/>' if bold}#{'<w:i/>' if italic}</w:rPr><w:t xml:space="preserve">#{esc text}</w:t></w:r>)
end
TAB = '<w:r><w:tab/></w:r>'
def para(style, *runs) %(<w:p><w:pPr><w:pStyle w:val="#{style}"/></w:pPr>#{runs.join}</w:p>) end
def link(id, text) %(<w:hyperlink r:id="#{id}">#{run text}</w:hyperlink>) end

def entry(x, bullets)
  [para('Entry', run(x['org'], bold: true), TAB, run(x['place'])),
   para('Role', run(x['role'], italic: true), TAB, run(x['dates'])),
   *(bullets || []).map { |b| para('ListBullet', run(b)) }]
end

def document(t, phone)
  cv, me = t['cv'], t['person']
  by_id = t['timeline'].map { |x| [x['id'], x] }.to_h
  contact = [run([me['city'], phone].compact.join(' | ') + ' | '), link('rId10', me['email'])]
  body = [para('Title', run(me['name'])), para('Contact', *contact), para('Contact', link('rId11', me['linkedinText']))]
  body << para('Heading1', run(cv['experienceTitle']))
  cv['experience'].each { |id| x = by_id.fetch(id); body.concat entry(x, x['cvBullets'] || x['bullets']) }
  body << para('Heading1', run(cv['educationTitle']))
  cv['education'].each { |id| x = by_id.fetch(id); body.concat entry(x, x['cvBullets']) }
  [['languagesTitle', 'languages'], ['otherTitle', 'other']].each do |title, key|
    body << para('Heading1', run(cv[title]))
    cv[key].each { |o| body << para('Line', run(o['label'] + ': ', bold: true), run(o['text'])) }
  end
  %(#{HEAD}<w:document #{W}><w:body>#{body.join}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>)
end

def styles(lang)
  st = lambda do |id, name, ppr, rpr = '', based = 'Normal'|
    %(<w:style w:type="paragraph" w:styleId="#{id}"><w:name w:val="#{name}"/><w:basedOn w:val="#{based}"/><w:qFormat/><w:pPr>#{ppr}</w:pPr><w:rPr>#{rpr}</w:rPr></w:style>)
  end
  tab = %(<w:tabs><w:tab w:val="right" w:pos="#{TEXT_WIDTH}"/></w:tabs>)
  %(#{HEAD}<w:styles #{W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="#{lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>) +
    %(<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>) +
    st['Title', 'Title', '<w:spacing w:after="40"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="32"/><w:szCs w:val="32"/>'] +
    st['Contact', 'Contact', '<w:jc w:val="center"/>'] +
    st['Heading1', 'heading 1', '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="200" w:after="40"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="24"/><w:szCs w:val="24"/>'] +
    st['Entry', 'Entry', "<w:keepNext/>#{tab}<w:spacing w:before=\"100\"/>"] +
    st['Role', 'Role', tab] +
    st['ListBullet', 'List Bullet', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:ind w:left="360" w:hanging="240"/>'] +
    st['Line', 'Line', '<w:spacing w:before="20"/>'] + '</w:styles>'
end

def write_docx(path, t, phone)
  me = t['person']
  office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  pkg = 'http://schemas.openxmlformats.org/package/2006'
  files = {
    '[Content_Types].xml' => %(#{HEAD}<Types xmlns="#{pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>),
    '_rels/.rels' => %(#{HEAD}<Relationships xmlns="#{pkg}/relationships"><Relationship Id="rId1" Type="#{office}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="#{pkg}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>),
    'docProps/core.xml' => %(#{HEAD}<cp:coreProperties xmlns:cp="#{pkg}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>#{esc t['cv']['docTitle']}</dc:title><dc:creator>#{esc me['name']}</dc:creator><dc:language>#{t['lang']}</dc:language></cp:coreProperties>),
    'word/document.xml' => document(t, phone),
    'word/styles.xml' => styles(t['lang'] == 'es' ? 'es-ES' : 'en-GB'),
    'word/settings.xml' => %(#{HEAD}<w:settings #{W}><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>),
    'word/numbering.xml' => %(#{HEAD}<w:numbering #{W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>),
    'word/_rels/document.xml.rels' => %(#{HEAD}<Relationships xmlns="#{pkg}/relationships"><Relationship Id="rId1" Type="#{office}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="#{office}/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="#{office}/settings" Target="settings.xml"/><Relationship Id="rId10" Type="#{office}/hyperlink" Target="mailto:#{me['email']}" TargetMode="External"/><Relationship Id="rId11" Type="#{office}/hyperlink" Target="#{me['linkedinUrl']}" TargetMode="External"/></Relationships>)
  }
  path = File.expand_path(path)
  Dir.mktmpdir do |dir|
    files.each { |name, xml| f = File.join(dir, name); FileUtils.mkdir_p(File.dirname(f)); File.write(f, xml) }
    FileUtils.rm_f(path)
    Dir.chdir(dir) { system('zip', '-q', '-X', path, *files.keys) or abort "No se pudo crear #{path}" }
  end
end

def word_to_pdf(docx, pdf)
  script = <<~AS
    on run argv
      with timeout of 90 seconds
        tell application "Microsoft Word"
          repeat 60 times
            if exists document (item 3 of argv) then exit repeat
            delay 0.5
          end repeat
          set d to document (item 3 of argv)
          save as d file name (item 2 of argv) file format format PDF
          close document (item 3 of argv) saving no
        end tell
      end timeout
    end run
  AS
  FileUtils.rm_f(pdf)
  # `open` da a Word acceso al archivo sin que pregunte
  system('open', '-g', '-a', 'Microsoft Word', File.expand_path(docx))
  system('osascript', '-e', script, File.expand_path(docx), File.expand_path(pdf), File.basename(docx))
  File.exist?(pdf) or abort "Word no ha creado #{pdf}. Ábrelo en Word y usa Archivo > Guardar como > PDF."
end

texts = %w[es en].map { |l| [l, JSON.parse(File.read("content/#{l}.json"))] }.to_h
write_meta(texts['es'])

phone_file = 'privado/telefono.txt'
phone = File.exist?(phone_file) ? File.read(phone_file).strip : nil
warn "Aviso: falta #{phone_file}; solo genero los CV de la web." unless phone
FileUtils.mkdir_p(%w[cv descargas privado])
texts.each do |l, t|
  name = "CV_Alberto_Cobaleda_#{l.upcase}"
  if phone
    write_docx("cv/#{name}.docx", t, phone)
    word_to_pdf("cv/#{name}.docx", "cv/#{name}.pdf")
  end
  write_docx("privado/#{name}_web.docx", t, nil)
  word_to_pdf("privado/#{name}_web.docx", "descargas/#{name}_web.pdf")
end
puts 'Listo: cv/ (con teléfono, privado) y descargas/ (sin teléfono, para la web).'
