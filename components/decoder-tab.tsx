import React, { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

const DecoderTab: React.FC = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [format, setFormat] = useState('Plain');
  const [mode, setMode] = useState('decode');

  const handleProcess = () => {
    if (mode === 'decode') {
      // Logic to handle decoding based on the selected format
      switch (format) {
        case 'URL':
          try {
            setOutput(decodeURIComponent(input));
          } catch (e) {
            setOutput('Error: Invalid URL encoding');
          }
          break;
        case 'Base64':
          try {
            setOutput(atob(input));
          } catch (e) {
            setOutput('Error: Invalid Base64 encoding');
          }
          break;
        case 'HTML':
          // Basic HTML decoding
          const txt = document.createElement("textarea");
          txt.innerHTML = input;
          setOutput(txt.value);
          break;
        case 'ASCII hex':
          try {
              setOutput(
                  input.split(' ').map(hex => String.fromCharCode(parseInt(hex, 16))).join('')
              );
          } catch (e) {
              setOutput('Error: Invalid ASCII hex encoding');
          }
          break;
        case 'Hex':
          try {
              let hex = input.toString();
              let str = '';
              for (let i = 0; i < hex.length; i += 2)
                  str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
              setOutput(str);
          } catch (e) {
              setOutput('Error: Invalid Hex encoding');
          }
          break;
        case 'Octal':
          try {
              setOutput(
                  input.split(' ').map(oct => String.fromCharCode(parseInt(oct, 8))).join('')
              );
          } catch (e) {
              setOutput('Error: Invalid Octal encoding');
          }
          break;
        case 'Binary':
          try {
              setOutput(
                  input.split(' ').map(bin => String.fromCharCode(parseInt(bin, 2))).join('')
              );
          } catch (e) {
              setOutput('Error: Invalid Binary encoding');
          }
          break;
        case 'Gzip':
          setOutput('Gzip decoding is not supported in the browser.');
          break;
        default:
          setOutput(input);
      }
    } else {
      // Logic to handle encoding based on the selected format
      switch (format) {
        case 'URL':
          setOutput(encodeURIComponent(input));
          break;
        case 'Base64':
          setOutput(btoa(input));
          break;
        case 'HTML':
          const element = document.createElement('div');
          element.innerText = input;
          setOutput(element.innerHTML);
          break;
        case 'ASCII hex':
          setOutput(
            input.split('').map(char => char.charCodeAt(0).toString(16)).join(' ')
          );
          break;
        case 'Hex':
          let hexOutput = '';
          for (let i = 0; i < input.length; i++) {
            hexOutput += input.charCodeAt(i).toString(16);
          }
          setOutput(hexOutput);
          break;
        case 'Octal':
          setOutput(
            input.split('').map(char => '0' + char.charCodeAt(0).toString(8)).join(' ')
          );
          break;
        case 'Binary':
          setOutput(
            input.split('').map(char => char.charCodeAt(0).toString(2)).join(' ')
          );
          break;
        case 'Gzip':
          setOutput('Gzip encoding is not supported in the browser.');
          break;
        default:
          setOutput(input);
      }
    }
  };

  return (
    <div className="h-full flex flex-col p-4 space-y-4">
      <div className="flex-grow flex flex-col space-y-4">
        <Textarea
          placeholder="Input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-grow"
        />
        <div className="flex items-center space-x-2">
          <Select onValueChange={setMode} defaultValue="decode">
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="decode">Decode</SelectItem>
              <SelectItem value="encode">Encode</SelectItem>
            </SelectContent>
          </Select>
          <Select onValueChange={setFormat} defaultValue="Plain">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="as..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Plain">Plain</SelectItem>
              <SelectItem value="URL">URL</SelectItem>
              <SelectItem value="HTML">HTML</SelectItem>
              <SelectItem value="Base64">Base64</SelectItem>
              <SelectItem value="ASCII hex">ASCII hex</SelectItem>
              <SelectItem value="Hex">Hex</SelectItem>
              <SelectItem value="Octal">Octal</SelectItem>
              <SelectItem value="Binary">Binary</SelectItem>
              <SelectItem value="Gzip">Gzip</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleProcess} className="bg-orange-600 hover:bg-orange-700">
            {mode === 'decode' ? 'Decode' : 'Encode'}
          </Button>
        </div>
        <Textarea placeholder="Output" value={output} readOnly className="flex-grow" />
      </div>
    </div>
  );
};

export default DecoderTab;
